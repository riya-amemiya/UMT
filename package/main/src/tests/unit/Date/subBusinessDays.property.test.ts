import { array, assert, integer, oneof, pre, property } from "fast-check";

import { OneHourMs } from "@/Consts/clock";
import { addBusinessDays } from "@/Date/addBusinessDays";
import { isBusinessDay } from "@/Date/isBusinessDay";
import { subBusinessDays } from "@/Date/subBusinessDays";

describe("subBusinessDays properties", () => {
  // Days are counted from Sunday 2012-01-01; zones have skipped no day since.
  // No zone has changed its clocks between 08:00 and 20:00 since then either.
  const days = integer({ min: 500, max: 150_000 });
  const times = integer({ min: 8 * OneHourMs, max: 20 * OneHourMs - 1 });
  const holidayOffsets = array(
    oneof(integer({ min: -8, max: 8 }), integer({ min: -90, max: 90 })),
  );
  const dateAt = (day: number, time: number): Date =>
    new Date(2012, 0, 1 + day, 0, 0, 0, time);

  it("undoes addBusinessDays from a business day", async () => {
    await assert(
      property(
        days,
        times,
        integer({ min: -60, max: 60 }),
        holidayOffsets,
        (day, time, amount, offsets) => {
          const date = dateAt(day, time);
          const holidays = offsets.map((offset) => dateAt(day + offset, time));
          pre(isBusinessDay(date, holidays));
          expect(
            subBusinessDays(
              addBusinessDays(date, amount, holidays),
              amount,
              holidays,
            ),
          ).toEqual(date);
        },
      ),
    );
  });

  it("goes back to an earlier business day for a positive amount", async () => {
    await assert(
      property(
        days,
        times,
        integer({ min: 1, max: 60 }),
        holidayOffsets,
        (day, time, amount, offsets) => {
          const date = dateAt(day, time);
          const holidays = offsets.map((offset) => dateAt(day + offset, time));
          const result = subBusinessDays(date, amount, holidays);
          expect(result.getTime()).toBeLessThan(date.getTime());
          expect(isBusinessDay(result, holidays)).toBe(true);
          expect(
            Array.from({ length: 200 }, (_, index) =>
              dateAt(day - 1 - index, time),
            ).filter(
              (candidate) =>
                candidate >= result && isBusinessDay(candidate, holidays),
            ),
          ).toHaveLength(amount);
        },
      ),
    );
  });

  it("adds the negated amount", async () => {
    await assert(
      property(
        days,
        times,
        integer({ min: -60, max: 60 }),
        holidayOffsets,
        (day, time, amount, offsets) => {
          const holidays = offsets.map((offset) => dateAt(day + offset, time));
          expect(subBusinessDays(dateAt(day, time), amount, holidays)).toEqual(
            addBusinessDays(dateAt(day, time), -amount, holidays),
          );
        },
      ),
    );
  });
});
