import { array, assert, compareFunc, double, property } from "fast-check";

import { median } from "@/Math/median";

const numbers = array(
  // The two middle values are added, so their sum has to stay finite.
  double({
    min: -Number.MAX_VALUE / 2,
    max: Number.MAX_VALUE / 2,
    noNaN: true,
  }),
  { minLength: 1 },
);

describe("median properties", () => {
  it("has at least half of the values on each side", async () => {
    await assert(
      property(numbers, (values) => {
        const middle = median(values);
        expect(
          values.filter((value) => value <= middle).length * 2,
        ).toBeGreaterThanOrEqual(values.length);
        expect(
          values.filter((value) => value >= middle).length * 2,
        ).toBeGreaterThanOrEqual(values.length);
      }),
    );
  });

  it("is the element with equally many values before and after it for distinct odd counts", async () => {
    await assert(
      property(numbers, (values) => {
        const distinct = [...new Set(values)];
        const odd = distinct.slice(distinct.length % 2 === 0 ? 1 : 0);
        const middle = median(odd);
        expect(odd).toContain(middle);
        expect(odd.filter((value) => value < middle)).toHaveLength(
          odd.filter((value) => value > middle).length,
        );
      }),
    );
  });

  it("averages the two middle values of an even count", async () => {
    await assert(
      property(numbers, (values) => {
        const doubled = [...values, ...values];
        const sorted = doubled.toSorted((a, b) => a - b);
        // Adding 0 merges -0 and 0, which compare as equal.
        expect(median(doubled) + 0).toBe(
          (sorted[values.length - 1] + sorted[values.length]) / 2 + 0,
        );
      }),
    );
  });

  it("ignores the order of the input and does not change it", async () => {
    await assert(
      property(numbers, compareFunc<number>(), (values, compare) => {
        const snapshot = [...values];
        expect(median(values.toSorted(compare)) + 0).toBe(median(values) + 0);
        expect(values).toEqual(snapshot);
      }),
    );
  });
});
