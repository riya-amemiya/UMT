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
import { isSame } from "@/Date/isSame";
import { startOf } from "@/Date/startOf";

describe("isSame properties", () => {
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

  it("compares exact timestamps without a unit", async () => {
    await assert(
      property(
        dateArbitrary({ noInvalidDate: true }),
        dateArbitrary({ noInvalidDate: true }),
        (left, right) => {
          expect(isSame(left, right)).toBe(left.getTime() === right.getTime());
          expect(isSame(left, new Date(left))).toBe(true);
        },
      ),
    );
  });

  it("holds exactly when neither date precedes the unit of the other", async () => {
    await assert(
      property(pairs, units, ([left, right], unit) => {
        expect(isSame(left, right, unit)).toBe(
          startOf(right, unit) <= left && startOf(left, unit) <= right,
        );
      }),
    );
  });

  it("is reflexive and symmetric", async () => {
    await assert(
      property(pairs, units, ([left, right], unit) => {
        expect(isSame(left, new Date(left), unit)).toBe(true);
        expect(isSame(left, right, unit)).toBe(isSame(right, left, unit));
      }),
    );
  });
});
