import {
  assert,
  constantFrom,
  date as dateArbitrary,
  integer,
  nat,
  oneof,
  property,
  tuple,
} from "fast-check";

import {
  OneDayMs,
  OneHourMs,
  OneMinuteMs,
  OneSecondMs,
  OneWeekMs,
} from "@/Consts/clock";
import { addDuration } from "@/Date/addDuration";
import { diff } from "@/Date/diff";

describe("diff properties", () => {
  const dates = dateArbitrary({
    min: new Date("0001-01-02T00:00:00Z"),
    max: new Date("9999-12-30T00:00:00Z"),
    noInvalidDate: true,
  });
  const pairs = tuple(
    dates,
    oneof(
      integer({ min: -2 * OneWeekMs, max: 2 * OneWeekMs }),
      integer({ min: -800 * OneDayMs, max: 800 * OneDayMs }),
    ),
  ).map(
    ([date, distance]) => [date, new Date(date.getTime() + distance)] as const,
  );
  const units = constantFrom("ms", "s", "m", "h", "d", "w", "M", "y");

  it("leaves a remainder shorter than one unit, toward zero, for fixed units", async () => {
    await assert(
      property(
        oneof(pairs, tuple(dates, dates)),
        constantFrom(
          ["ms", 1] as const,
          ["s", OneSecondMs] as const,
          ["m", OneMinuteMs] as const,
          ["h", OneHourMs] as const,
          ["d", OneDayMs] as const,
          ["w", OneWeekMs] as const,
        ),
        ([left, right], [unit, length]) => {
          const distance = left.getTime() - right.getTime();
          const covered = diff(left, right, unit) * length;
          expect(Math.abs(distance) - Math.abs(covered)).toBeGreaterThanOrEqual(
            0,
          );
          expect(Math.abs(distance - covered)).toBeLessThan(length);
        },
      ),
    );
  });

  it("counts complete calendar months and years on the wall clock", async () => {
    // Every month is laid out as 31 days, so dividing by that length counts the
    // months whose day and time have been reached.
    const monthLength = 31 * OneDayMs;
    const position = (date: Date): number =>
      (date.getFullYear() * 12 + date.getMonth()) * monthLength +
      (date.getDate() - 1) * OneDayMs +
      date.getHours() * OneHourMs +
      date.getMinutes() * OneMinuteMs +
      date.getSeconds() * OneSecondMs +
      date.getMilliseconds();
    await assert(
      property(oneof(pairs, tuple(dates, dates)), ([left, right]) => {
        const distance = position(left) - position(right);
        expect(diff(left, right, "M") + 0).toBe(
          Math.trunc(distance / monthLength) + 0,
        );
        expect(diff(left, right, "y") + 0).toBe(
          Math.trunc(distance / (12 * monthLength)) + 0,
        );
      }),
    );
  });

  it("changes only its sign when the dates are swapped", async () => {
    await assert(
      property(pairs, units, ([left, right], unit) => {
        expect(diff(left, right, unit) + 0).toBe(0 - diff(right, left, unit));
        expect(diff(left, left, unit)).toBe(0);
      }),
    );
  });

  it("recovers the amount added by addDuration when no day is clamped", async () => {
    await assert(
      property(
        integer({ min: 2033, max: 9000 }),
        nat(11),
        integer({ min: 1, max: 28 }),
        // No zone has changed its clocks between 08:00 and 20:00 since 2012.
        integer({ min: 8 * OneHourMs, max: 20 * OneHourMs - 1 }),
        integer({ min: -20, max: 20 }),
        units,
        (year, month, day, time, amount, unit) => {
          const date = new Date(year, month, day, 0, 0, 0, time);
          expect(diff(addDuration(date, amount, unit), date, unit)).toBe(
            amount,
          );
        },
      ),
    );
  });
});
