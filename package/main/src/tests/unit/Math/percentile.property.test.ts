import {
  array,
  assert,
  compareFunc,
  double,
  integer,
  nat,
  property,
} from "fast-check";

import { percentile } from "@/Math/percentile";

const magnitude = 1_000_000;
const numbers = array(integer({ min: -magnitude, max: magnitude }), {
  minLength: 1,
});
const rank = double({ min: 0, max: 100, noNaN: true });
const tolerance = (count: number) => 8 * Number.EPSILON * magnitude * count;

describe("percentile properties", () => {
  it("interpolates between the neighbouring order statistics", async () => {
    await assert(
      property(numbers, nat(100), (values, percent) => {
        const sorted = values.toSorted((a, b) => a - b);
        const position = percent * (values.length - 1);
        const index = (position - (position % 100)) / 100;
        const lower = sorted[index];
        const upper = sorted[Math.min(index + 1, values.length - 1)];
        expect(
          Math.abs(
            percentile(values, percent) -
              (lower * (100 - (position % 100)) + upper * (position % 100)) /
                100,
          ),
        ).toBeLessThanOrEqual(tolerance(values.length));
      }),
    );
  });

  it("returns the minimum at 0 and the maximum at 100", async () => {
    await assert(
      property(numbers, (values) => {
        expect(percentile(values, 0)).toBe(Math.min(...values));
        expect(percentile(values, 100)).toBe(Math.max(...values));
      }),
    );
  });

  it("does not decrease when the percentile grows", async () => {
    await assert(
      property(numbers, rank, rank, (values, p, q) => {
        expect(
          percentile(values, Math.max(p, q)) -
            percentile(values, Math.min(p, q)),
        ).toBeGreaterThanOrEqual(-tolerance(values.length));
      }),
    );
  });

  it("ignores the order of the input and does not change it", async () => {
    await assert(
      property(numbers, rank, compareFunc<number>(), (values, p, compare) => {
        const snapshot = [...values];
        expect(percentile(values.toSorted(compare), p)).toBe(
          percentile(values, p),
        );
        expect(values).toEqual(snapshot);
      }),
    );
  });

  it("returns NaN for an empty array", async () => {
    await assert(
      property(rank, (p) => {
        expect(percentile([], p)).toBeNaN();
      }),
    );
  });
});
