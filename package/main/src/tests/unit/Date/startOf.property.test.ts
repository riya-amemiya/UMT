import {
  assert,
  constantFrom,
  integer,
  nat,
  property,
  subarray,
  tuple,
} from "fast-check";

import { OneDayMs, OneHourMs, OneMinuteMs, OneSecondMs } from "@/Consts/clock";
import { startOf } from "@/Date/startOf";

describe("startOf properties", () => {
  const nestedUnits = [
    "second",
    "minute",
    "hour",
    "day",
    "month",
    "quarter",
    "year",
  ] as const;
  const units = constantFrom(...nestedUnits, "week" as const);
  // The Date constructor picks the first pass through an hour that a clock
  // change repeats, so the second pass is left out: the expected start would be
  // in the first one. Several zones skipped a whole day up to 2011, none since.
  const dates = tuple(integer({ min: 2, max: 150_000 }), nat(OneDayMs - 1)).map(
    ([day, ms]) => new Date(2012, 0, day, 0, 0, 0, ms),
  );

  const monthsPerUnit: Record<string, number> = {
    month: 1,
    quarter: 3,
    year: 12,
  };
  const floorWallClock = (date: Date, unit: string): Date => {
    const wallClock = Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds(),
      date.getMilliseconds(),
    );
    switch (unit) {
      case "second": {
        return new Date(wallClock - (wallClock % OneSecondMs));
      }
      case "minute": {
        return new Date(wallClock - (wallClock % OneMinuteMs));
      }
      case "hour": {
        return new Date(wallClock - (wallClock % OneHourMs));
      }
      case "day": {
        return new Date(wallClock - (wallClock % OneDayMs));
      }
      case "week": {
        // 1970-01-04 was a Sunday.
        return new Date(
          wallClock - ((wallClock - 3 * OneDayMs) % (7 * OneDayMs)),
        );
      }
      default: {
        const months = monthsPerUnit[unit];
        return new Date(
          Date.UTC(
            date.getFullYear(),
            date.getMonth() - (date.getMonth() % months),
          ),
        );
      }
    }
  };

  it("matches flooring the wall clock on the UTC calendar", async () => {
    await assert(
      property(dates, units, (date, unit) => {
        const floored = floorWallClock(date, unit);
        expect(startOf(date, unit)).toEqual(
          new Date(
            floored.getUTCFullYear(),
            floored.getUTCMonth(),
            floored.getUTCDate(),
            floored.getUTCHours(),
            floored.getUTCMinutes(),
            floored.getUTCSeconds(),
          ),
        );
      }),
    );
  });

  it("never returns an instant after the input", async () => {
    await assert(
      property(dates, units, (date, unit) => {
        expect(startOf(date, unit).getTime()).toBeLessThanOrEqual(
          date.getTime(),
        );
      }),
    );
  });

  it("is idempotent and leaves the input unchanged", async () => {
    await assert(
      property(dates, units, (date, unit) => {
        const before = date.getTime();
        const start = startOf(date, unit);
        expect(startOf(start, unit)).toEqual(start);
        expect(date.getTime()).toBe(before);
      }),
    );
  });

  it("ignores a prior truncation to a smaller nested unit", async () => {
    await assert(
      property(
        dates,
        subarray([...nestedUnits], { minLength: 2, maxLength: 2 }),
        (date, [smaller, larger]) => {
          expect(startOf(startOf(date, smaller), larger)).toEqual(
            startOf(date, larger),
          );
        },
      ),
    );
  });
});
