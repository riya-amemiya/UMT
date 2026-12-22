import {
  assert,
  constantFrom,
  integer,
  nat,
  oneof,
  property,
  tuple,
} from "fast-check";

import { OneDayMs, OneHourMs, OneMinuteMs, OneSecondMs } from "@/Consts/clock";
import { endOf } from "@/Date/endOf";
import { startOf } from "@/Date/startOf";

describe("endOf properties", () => {
  const units = constantFrom(
    "second",
    "minute",
    "hour",
    "day",
    "week",
    "month",
    "quarter",
    "year",
  );
  const days = integer({ min: 2, max: 150_000 });
  const timesOfDay = nat(OneDayMs - 1);
  // Greenland skips the last hour of one Saturday a year, where endOf lands in
  // the next day.
  const hasLastHour = (date: Date): boolean =>
    [date.getDate(), date.getDate() - date.getDay() + 6].every(
      (day) =>
        new Date(
          date.getFullYear(),
          date.getMonth(),
          day,
          23,
          59,
        ).getHours() === 23,
    );
  // The Date constructor picks the first pass through an hour that a clock
  // change repeats. The second pass is left out: endOf jumps back to the first
  // one there, before its input. Several zones skipped a whole day up to 2011,
  // none since.
  const dates = tuple(days, timesOfDay)
    .map(([day, ms]) => new Date(2012, 0, day, 0, 0, 0, ms))
    .filter(hasLastHour);
  const pairs = tuple(
    days,
    timesOfDay,
    oneof(
      integer({ min: -2 * OneSecondMs, max: 2 * OneSecondMs }),
      integer({ min: -2 * OneHourMs, max: 2 * OneHourMs }),
      integer({ min: 0, max: 400 * OneDayMs }),
    ),
  )
    .map(([day, ms, distance]) =>
      [ms, ms + distance].map((time) => new Date(2012, 0, day, 0, 0, 0, time)),
    )
    .filter((pair) => pair.every(hasLastHour));
  const monthsPerUnit: Record<string, number> = {
    month: 1,
    quarter: 3,
    year: 12,
  };
  const lastWallClock = (date: Date, unit: string): Date => {
    const wallClock = Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds(),
      date.getMilliseconds(),
    );
    const lastOfPeriod = (period: number, origin = 0): Date =>
      new Date(wallClock - ((wallClock - origin) % period) + period - 1);
    switch (unit) {
      case "second": {
        return lastOfPeriod(OneSecondMs);
      }
      case "minute": {
        return lastOfPeriod(OneMinuteMs);
      }
      case "hour": {
        return lastOfPeriod(OneHourMs);
      }
      case "day": {
        return lastOfPeriod(OneDayMs);
      }
      case "week": {
        // 1970-01-04 was a Sunday.
        return lastOfPeriod(7 * OneDayMs, 3 * OneDayMs);
      }
      default: {
        const months = monthsPerUnit[unit];
        return new Date(
          Date.UTC(
            date.getFullYear(),
            date.getMonth() - (date.getMonth() % months) + months,
          ) - 1,
        );
      }
    }
  };

  it("matches the last millisecond of the period on the UTC calendar", async () => {
    await assert(
      property(dates, units, (date, unit) => {
        const last = lastWallClock(date, unit);
        expect(endOf(date, unit)).toEqual(
          new Date(
            last.getUTCFullYear(),
            last.getUTCMonth(),
            last.getUTCDate(),
            last.getUTCHours(),
            last.getUTCMinutes(),
            last.getUTCSeconds(),
            999,
          ),
        );
      }),
    );
  });

  it("encloses the input together with startOf", async () => {
    await assert(
      property(dates, units, (date, unit) => {
        expect(endOf(date, unit).getTime()).toBeGreaterThanOrEqual(
          date.getTime(),
        );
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
        const end = endOf(date, unit);
        expect(endOf(end, unit)).toEqual(end);
        expect(date.getTime()).toBe(before);
      }),
    );
  });

  it("coincides for two dates exactly when their starts coincide", async () => {
    await assert(
      property(pairs, units, ([left, right], unit) => {
        expect(
          endOf(left, unit).getTime() === endOf(right, unit).getTime(),
        ).toBe(
          startOf(left, unit).getTime() === startOf(right, unit).getTime(),
        );
      }),
    );
  });
});
