import { assert, double, property } from "fast-check";

import { inRange } from "@/Math/inRange";

const bound = double({ noNaN: true });

describe("inRange properties", () => {
  it("includes the lower bound and excludes the upper bound", async () => {
    await assert(
      property(bound, bound, (start, end) => {
        const isNonEmpty = start !== end;
        expect(inRange(Math.min(start, end), start, end)).toBe(isNonEmpty);
        expect(inRange(Math.max(start, end), start, end)).toBe(false);
      }),
    );
  });

  it("accepts a value exactly when one bound is at most the value and the other is above it", async () => {
    await assert(
      property(bound, bound, bound, (value, start, end) => {
        const boundsAbove = [start, end].filter((limit) => limit > value);
        expect(inRange(value, start, end)).toBe(boundsAbove.length === 1);
        expect(inRange(value, end, start)).toBe(boundsAbove.length === 1);
      }),
    );
  });

  it("uses 0 as the other bound when end is omitted", async () => {
    await assert(
      property(bound, bound, (value, start) => {
        expect(inRange(value, start)).toBe(inRange(value, 0, start));
      }),
    );
  });

  it("never contains NaN", async () => {
    await assert(
      property(bound, bound, (start, end) => {
        expect(inRange(Number.NaN, start, end)).toBe(false);
      }),
    );
  });
});
