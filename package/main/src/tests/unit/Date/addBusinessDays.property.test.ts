import {
  array,
  assert,
  constantFrom,
  integer,
  oneof,
  property,
} from "fast-check";

import { OneHourMs } from "@/Consts/clock";
import { addBusinessDays } from "@/Date/addBusinessDays";

describe("addBusinessDays properties", () => {
  // Days are counted from Sunday 2012-01-01; zones have skipped no day since.
  // No zone has changed its clocks between 08:00 and 20:00 since then either.
  const days = integer({ min: 500, max: 150_000 });
  const times = integer({ min: 8 * OneHourMs, max: 20 * OneHourMs - 1 });
  const holidayOffsets = array(
    oneof(integer({ min: -8, max: 8 }), integer({ min: -90, max: 90 })),
  );
  const dateAt = (day: number, time: number): Date =>
    new Date(2012, 0, 1 + day, 0, 0, 0, time);
  const amounts = integer({ min: -60, max: 60 });

  it("lands where walking day by day lands and keeps the time of day", async () => {
    await assert(
      property(
        days,
        times,
        amounts,
        holidayOffsets,
        times,
        (day, time, amount, offsets, holidayTime) => {
          let expected = day;
          let remaining = Math.abs(amount);
          while (remaining > 0) {
            expected += Math.sign(amount);
            if (
              expected % 7 !== 0 &&
              expected % 7 !== 6 &&
              !offsets.includes(expected - day)
            ) {
              remaining -= 1;
            }
          }
          expect(
            addBusinessDays(
              dateAt(day, time),
              amount,
              offsets.map((offset) => dateAt(day + offset, holidayTime)),
            ),
          ).toEqual(dateAt(expected, time));
        },
      ),
    );
  });

  it("adds up over consecutive steps in the same direction", async () => {
    await assert(
      property(
        days,
        times,
        integer({ min: 0, max: 40 }),
        integer({ min: 0, max: 40 }),
        constantFrom(1, -1),
        holidayOffsets,
        (day, time, first, second, sign, offsets) => {
          const date = dateAt(day, time);
          const holidays = offsets.map((offset) => dateAt(day + offset, time));
          expect(
            addBusinessDays(
              addBusinessDays(date, sign * first, holidays),
              sign * second,
              holidays,
            ),
          ).toEqual(addBusinessDays(date, sign * (first + second), holidays));
        },
      ),
    );
  });

  it("moves a week per five days from a weekday without holidays", async () => {
    await assert(
      property(
        days.filter((day) => day % 7 !== 0 && day % 7 !== 6),
        times,
        integer({ min: -70, max: 10_000 }),
        (day, time, weeks) => {
          expect(addBusinessDays(dateAt(day, time), weeks * 5)).toEqual(
            dateAt(day + weeks * 7, time),
          );
        },
      ),
    );
  });

  it("returns a new date and leaves the arguments unchanged", async () => {
    await assert(
      property(
        days,
        times,
        amounts,
        holidayOffsets,
        (day, time, amount, offsets) => {
          const date = dateAt(day, time);
          const holidays = offsets.map((offset) => dateAt(day + offset, time));
          expect(addBusinessDays(date, amount, holidays)).not.toBe(date);
          expect(addBusinessDays(date, 0, holidays)).toEqual(date);
          expect(date).toEqual(dateAt(day, time));
          expect(holidays).toEqual(
            offsets.map((offset) => dateAt(day + offset, time)),
          );
        },
      ),
    );
  });
});
