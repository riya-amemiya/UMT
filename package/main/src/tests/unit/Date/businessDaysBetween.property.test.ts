import { array, assert, integer, oneof, pre, property } from "fast-check";

import { OneHourMs } from "@/Consts/clock";
import { addBusinessDays } from "@/Date/addBusinessDays";
import { businessDaysBetween } from "@/Date/businessDaysBetween";

describe("businessDaysBetween properties", () => {
  // Days are counted from Sunday 2012-01-01; zones have skipped no day since.
  // No zone has changed its clocks between 08:00 and 20:00 since then either.
  const days = integer({ min: 500, max: 150_000 });
  const times = integer({ min: 8 * OneHourMs, max: 20 * OneHourMs - 1 });
  const holidayOffsets = array(
    oneof(integer({ min: -8, max: 8 }), integer({ min: -90, max: 90 })),
  );
  const dateAt = (day: number, time: number): Date =>
    new Date(2012, 0, 1 + day, 0, 0, 0, time);
  const distances = integer({ min: -90, max: 90 });
  const isWeekday = (day: number): boolean => day % 7 !== 0 && day % 7 !== 6;

  it("counts the days after the start up to the end, whatever the time of day", async () => {
    await assert(
      property(
        days,
        times,
        distances,
        times,
        holidayOffsets,
        times,
        (day, startTime, distance, endTime, offsets, holidayTime) => {
          const direction = Math.sign(distance);
          let expected = 0;
          for (let step = 1; step <= Math.abs(distance); step++) {
            const offset = direction * step;
            if (isWeekday(day + offset) && !offsets.includes(offset)) {
              expected += direction;
            }
          }
          expect(
            businessDaysBetween(
              dateAt(day, startTime),
              dateAt(day + distance, endTime),
              offsets.map((offset) => dateAt(day + offset, holidayTime)),
            ),
          ).toBe(expected);
        },
      ),
    );
  });

  it("is the amount that addBusinessDays needs to reach a business day", async () => {
    await assert(
      property(
        days,
        times,
        distances,
        holidayOffsets,
        (day, time, distance, offsets) => {
          pre(isWeekday(day + distance) && !offsets.includes(distance));
          const start = dateAt(day, time);
          const end = dateAt(day + distance, time);
          const holidays = offsets.map((offset) => dateAt(day + offset, time));
          expect(
            addBusinessDays(
              start,
              businessDaysBetween(start, end, holidays),
              holidays,
            ),
          ).toEqual(end);
        },
      ),
    );
  });

  it("recovers the amount added by addBusinessDays", async () => {
    await assert(
      property(
        days,
        times,
        integer({ min: -60, max: 60 }),
        holidayOffsets,
        (day, time, amount, offsets) => {
          const start = dateAt(day, time);
          const holidays = offsets.map((offset) => dateAt(day + offset, time));
          expect(
            businessDaysBetween(
              start,
              addBusinessDays(start, amount, holidays),
              holidays,
            ),
          ).toBe(amount);
        },
      ),
    );
  });

  it("adds up over consecutive ranges in the same direction", async () => {
    await assert(
      property(
        days,
        times,
        integer({ min: 0, max: 90 }),
        integer({ min: 0, max: 90 }),
        holidayOffsets,
        (day, time, first, second, offsets) => {
          const start = dateAt(day, time);
          const middle = dateAt(day + first, time);
          const end = dateAt(day + first + second, time);
          const holidays = offsets.map((offset) => dateAt(day + offset, time));
          expect(businessDaysBetween(start, end, holidays)).toBe(
            businessDaysBetween(start, middle, holidays) +
              businessDaysBetween(middle, end, holidays),
          );
          expect(businessDaysBetween(end, start, holidays)).toBe(
            businessDaysBetween(end, middle, holidays) +
              businessDaysBetween(middle, start, holidays),
          );
        },
      ),
    );
  });
});
