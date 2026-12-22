import { array, assert, integer, nat, property } from "fast-check";

import { quantile } from "@/Math/quantile";

const magnitude = 1_000_000;
const numbers = array(integer({ min: -magnitude, max: magnitude }), {
  minLength: 1,
});

describe("quantile properties", () => {
  it("interpolates between the neighbouring order statistics", async () => {
    await assert(
      property(numbers, nat(10_000), (values, parts) => {
        const sorted = values.toSorted((a, b) => a - b);
        const position = parts * (values.length - 1);
        const index = (position - (position % 10_000)) / 10_000;
        const lower = sorted[index];
        const upper = sorted[Math.min(index + 1, values.length - 1)];
        const weight = (position % 10_000) / 10_000;
        expect(
          Math.abs(
            quantile(values, parts / 10_000) -
              (lower * (1 - weight) + upper * weight),
          ),
        ).toBeLessThanOrEqual(8 * Number.EPSILON * magnitude * values.length);
      }),
    );
  });

  it("mirrors around the median when the values are negated", async () => {
    await assert(
      property(numbers, nat(10_000), (values, parts) => {
        expect(
          Math.abs(
            quantile(values, parts / 10_000) +
              quantile(
                values.map((value) => -value),
                (10_000 - parts) / 10_000,
              ),
          ),
        ).toBeLessThanOrEqual(8 * Number.EPSILON * magnitude * values.length);
      }),
    );
  });

  // Returns 0.15000000000000002 for quantile([0, 1e9], 1.5e-7), because
  // multiplication(1.5e-7, 100) returns 1.5e-8; 150 is expected.
  it.fails("interpolates at quantiles below 1e-6", async () => {
    await assert(
      property(
        integer({ min: 1, max: 99 }),
        integer({ min: 7, max: 9 }),
        (units, scale) => {
          expect(
            quantile([0, 1_000_000_000], Number(`${units}e-${scale}`)),
          ).toBeCloseTo((units * 1_000_000_000) / 10 ** scale, 6);
        },
      ),
      { examples: [[15, 8]] },
    );
  });
});
