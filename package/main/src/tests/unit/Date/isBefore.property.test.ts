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

import { OneDayMs, OneHourMs, OneSecondMs } from "@/Consts/clock";
import { isAfter } from "@/Date/isAfter";
import { isBefore } from "@/Date/isBefore";
import { startOf } from "@/Date/startOf";

describe("isBefore properties", () => {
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
  // The Date constructor picks the first pass through an hour that a clock
  // change repeats. The second pass is left out: startOf jumps back to the first
  // one there. Several zones skipped a whole day up to 2011, none since.
  const pairs = tuple(
    integer({ min: 402, max: 150_000 }),
    nat(OneDayMs - 1),
    oneof(
      integer({ min: -2 * OneSecondMs, max: 2 * OneSecondMs }),
      integer({ min: -2 * OneHourMs, max: 2 * OneHourMs }),
      integer({ min: -400 * OneDayMs, max: 400 * OneDayMs }),
    ),
  ).map(
    ([day, ms, distance]) =>
      [
        new Date(2012, 0, day, 0, 0, 0, ms),
        new Date(2012, 0, day, 0, 0, 0, ms + distance),
      ] as const,
  );

  it("compares exact timestamps without a unit and is false for invalid dates", async () => {
    await assert(
      property(dateArbitrary(), dateArbitrary(), (date, compare) => {
        expect(isBefore(date, compare)).toBe(
          date.getTime() < compare.getTime(),
        );
        expect(isBefore(date, date)).toBe(false);
      }),
    );
  });

  it("holds exactly when the date precedes the start of the compared unit", async () => {
    await assert(
      property(pairs, units, ([date, compare], unit) => {
        expect(isBefore(date, compare, unit)).toBe(
          date < startOf(compare, unit),
        );
      }),
    );
  });

  it("mirrors isAfter when the arguments are swapped", async () => {
    await assert(
      property(pairs, units, ([date, compare], unit) => {
        expect(isBefore(date, compare, unit)).toBe(
          isAfter(compare, date, unit),
        );
      }),
    );
  });
});
