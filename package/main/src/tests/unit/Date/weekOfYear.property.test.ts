import { assert, integer, nat, property, tuple } from "fast-check";

import { OneDayMs } from "@/Consts/clock";
import { weekOfYear } from "@/Date/weekOfYear";

describe("weekOfYear properties", () => {
  // Several zones skipped a whole day up to 2011, none since.
  const dates = tuple(integer({ min: 2, max: 150_000 }), nat(OneDayMs - 1)).map(
    ([day, ms]) => new Date(2012, 0, day, 0, 0, 0, ms),
  );

  it("counts one week plus every Sunday after January 1", async () => {
    await assert(
      property(dates, (date) => {
        const sundays = Array.from(
          { length: 365 },
          (_, index) => new Date(Date.UTC(date.getFullYear(), 0, 2 + index)),
        ).filter(
          (day) =>
            day.getUTCDay() === 0 &&
            day.getTime() <=
              Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
        );
        expect(weekOfYear(date)).toBe(1 + sundays.length);
      }),
    );
  });

  it("is 1 on January 1 and between 53 and 54 on December 31", async () => {
    await assert(
      property(integer({ min: 2012, max: 9998 }), nat(23), (year, hour) => {
        expect(weekOfYear(new Date(year, 0, 1, hour))).toBe(1);
        expect(weekOfYear(new Date(year, 11, 31, hour))).toBeGreaterThanOrEqual(
          53,
        );
        expect(weekOfYear(new Date(year, 11, 31, hour))).toBeLessThanOrEqual(
          54,
        );
      }),
    );
  });

  // January 1 is built with the Date constructor, which moves years below 100
  // to the 1900s: 0050-06-15 gives a week near -99113 instead of 25.
  it.fails("stays between 1 and 54 for years below 100", async () => {
    await assert(
      property(nat(99), nat(364), (year, day) => {
        const date = new Date(0);
        date.setFullYear(year, 0, 1 + day);
        expect(weekOfYear(date)).toBeGreaterThanOrEqual(1);
        expect(weekOfYear(date)).toBeLessThanOrEqual(54);
      }),
      { examples: [[50, 165]] },
    );
  });
});
