import { assert, integer, nat, property, tuple } from "fast-check";

import { OneDayMs, OneHourMs } from "@/Consts/clock";
import { isSame } from "@/Date/isSame";
import { isSameDay } from "@/Date/isSameDay";

describe("isSameDay properties", () => {
  // Several zones skipped a whole day up to 2011, none since.
  const days = integer({ min: 4, max: 150_000 });
  // No zone has changed its clocks between 08:00 and 20:00 since 2012, so the
  // constructed date stays on the requested day.
  const times = integer({ min: 8 * OneHourMs, max: 20 * OneHourMs - 1 });

  it("holds exactly when the calendar day numbers are equal", async () => {
    await assert(
      property(
        days,
        integer({ min: -2, max: 2 }),
        times,
        times,
        (day, distance, leftTime, rightTime) => {
          expect(
            isSameDay(
              new Date(2012, 0, day, 0, 0, 0, leftTime),
              new Date(2012, 0, day + distance, 0, 0, 0, rightTime),
            ),
          ).toBe(distance === 0);
        },
      ),
    );
  });

  it("distinguishes equal days of different months and years", async () => {
    await assert(
      property(
        integer({ min: 2012, max: 9000 }),
        integer({ min: 1, max: 28 }),
        integer({ min: 1, max: 600 }),
        (year, day, months) => {
          expect(
            isSameDay(
              new Date(year, 0, day, 12),
              new Date(year, months, day, 12),
            ),
          ).toBe(false);
        },
      ),
    );
  });

  it("agrees with isSame at day granularity and is symmetric", async () => {
    await assert(
      property(
        tuple(days, nat(OneDayMs - 1)),
        integer({ min: -OneDayMs, max: OneDayMs }),
        ([day, ms], distance) => {
          const left = new Date(2012, 0, day, 0, 0, 0, ms);
          const right = new Date(2012, 0, day, 0, 0, 0, ms + distance);
          expect(isSameDay(left, right)).toBe(isSame(left, right, "day"));
          expect(isSameDay(left, right)).toBe(isSameDay(right, left));
          expect(isSameDay(left, left)).toBe(true);
        },
      ),
    );
  });
});
