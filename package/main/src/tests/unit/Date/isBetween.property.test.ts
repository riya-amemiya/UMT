import {
  array,
  assert,
  constantFrom,
  date as dateArbitrary,
  integer,
  nat,
  option,
  property,
  tuple,
} from "fast-check";

import { OneDayMs } from "@/Consts/clock";
import { isAfter } from "@/Date/isAfter";
import { isBefore } from "@/Date/isBefore";
import { isBetween } from "@/Date/isBetween";
import { isSame } from "@/Date/isSame";

describe("isBetween properties", () => {
  const inclusivities = constantFrom("()", "[]", "[)", "(]");
  const units = option(
    constantFrom(
      "second",
      "minute",
      "hour",
      "day",
      "week",
      "month",
      "quarter",
      "year",
    ),
    { nil: undefined },
  );
  // The Date constructor picks the first pass through an hour that a clock
  // change repeats. The second pass is left out: startOf jumps back to the first
  // one there. Several zones skipped a whole day up to 2011, none since.
  const clusters = tuple(
    integer({ min: 402, max: 150_000 }),
    array(tuple(integer({ min: -400, max: 400 }), nat(OneDayMs - 1)), {
      minLength: 4,
      maxLength: 4,
    }),
  ).map(([day, offsets]) =>
    offsets.map(
      ([distance, ms]) => new Date(2012, 0, day + distance, 0, 0, 0, ms),
    ),
  );

  it("compares exact timestamps without a unit", async () => {
    await assert(
      property(
        dateArbitrary(),
        dateArbitrary(),
        dateArbitrary(),
        inclusivities,
        (date, start, end, inclusivity) => {
          expect(isBetween(date, start, end, undefined, inclusivity)).toBe(
            (start.getTime() < date.getTime() ||
              (inclusivity.startsWith("[") &&
                start.getTime() === date.getTime())) &&
              (date.getTime() < end.getTime() ||
                (inclusivity.endsWith("]") &&
                  date.getTime() === end.getTime())),
          );
        },
      ),
    );
  });

  it("combines isAfter, isBefore and isSame at every granularity", async () => {
    await assert(
      property(
        clusters,
        units,
        inclusivities,
        ([date, start, end], unit, inclusivity) => {
          expect(isBetween(date, start, end, unit, inclusivity)).toBe(
            (isAfter(date, start, unit) ||
              (inclusivity.startsWith("[") && isSame(date, start, unit))) &&
              (isBefore(date, end, unit) ||
                (inclusivity.endsWith("]") && isSame(date, end, unit))),
          );
        },
      ),
    );
  });

  it("excludes both bounds by default", async () => {
    await assert(
      property(clusters, units, ([date, start, end], unit) => {
        expect(isBetween(date, start, end, unit)).toBe(
          isBetween(date, start, end, unit, "()"),
        );
        expect(isBetween(start, start, end, unit)).toBe(false);
        expect(isBetween(end, start, end, unit)).toBe(false);
      }),
    );
  });

  it("splits a half-open range into two disjoint half-open ranges", async () => {
    await assert(
      property(clusters, units, ([date, ...bounds], unit) => {
        const [from, middle, to] = bounds.toSorted(
          (left, right) => left.getTime() - right.getTime(),
        );
        expect(
          [
            isBetween(date, from, middle, unit, "[)"),
            isBetween(date, middle, to, unit, "[)"),
          ].filter(Boolean),
        ).toHaveLength(isBetween(date, from, to, unit, "[)") ? 1 : 0);
      }),
    );
  });

  it("is false for every date when the start is after the end", async () => {
    await assert(
      property(
        clusters,
        units,
        inclusivities,
        ([date, start, end], unit, inclusivity) => {
          expect(
            isAfter(start, end, unit) &&
              isBetween(date, start, end, unit, inclusivity),
          ).toBe(false);
        },
      ),
    );
  });
});
