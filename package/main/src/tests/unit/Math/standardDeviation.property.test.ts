import { array, assert, boolean, integer, property } from "fast-check";

import { standardDeviation } from "@/Math/standardDeviation";

const numbers = array(integer({ min: -1000, max: 1000 }), {
  minLength: 2,
  maxLength: 20,
});

describe("standardDeviation properties", () => {
  it("is the root mean square distance over all pairs", async () => {
    await assert(
      property(numbers, (values) => {
        let squares = 0;
        for (const x of values) {
          for (const y of values) {
            squares += (x - y) ** 2;
          }
        }
        expect(standardDeviation(values)).toBeCloseTo(
          Math.sqrt(squares / 2) / values.length,
          6,
        );
        expect(standardDeviation(values, true)).toBeCloseTo(
          Math.sqrt(squares / 2 / values.length / (values.length - 1)),
          6,
        );
      }),
    );
  });

  it("ignores a shift and scales with the absolute factor", async () => {
    await assert(
      property(
        numbers,
        integer({ min: -1000, max: 1000 }),
        integer({ min: -10, max: 10 }),
        boolean(),
        (values, shift, factor, isSample) => {
          expect(
            standardDeviation(
              values.map((value) => value * factor + shift),
              isSample,
            ),
          ).toBeCloseTo(
            standardDeviation(values, isSample) * Math.abs(factor),
            5,
          );
        },
      ),
    );
  });

  it("is at most half of the range for a population", async () => {
    await assert(
      property(numbers, (values) => {
        const range = Math.max(...values) - Math.min(...values);
        expect(standardDeviation(values)).toBeLessThanOrEqual(
          (range / 2) * (1 + 16 * Number.EPSILON),
        );
      }),
    );
  });

  // Returns 0 for standardDeviation([0, 0.001]), because variance rounds the
  // squared deviation 2.5e-7 away; 0.0005 is expected.
  it.fails("does not lose deviations below 1e-3", async () => {
    await assert(
      property(
        integer({ min: 1, max: 999 }),
        integer({ min: 3, max: 6 }),
        (units, scale) => {
          const value = Number(`${units}e-${scale}`);
          expect(standardDeviation([0, value]) / value).toBeCloseTo(0.5, 10);
        },
      ),
      { examples: [[1, 3]] },
    );
  });
});
