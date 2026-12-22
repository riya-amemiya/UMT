import { array, assert, boolean, integer, nat, property } from "fast-check";

import { variance } from "@/Math/variance";

const numbers = array(integer({ min: -1000, max: 1000 }), {
  minLength: 2,
  maxLength: 20,
});
const tolerance = 64 * Number.EPSILON * 1000 ** 2;

const exactVariance = (values: number[], divisor: number) => {
  let sum = 0;
  let sumOfSquares = 0;
  for (const value of values) {
    sum += value;
    sumOfSquares += value * value;
  }
  return (values.length * sumOfSquares - sum * sum) / values.length / divisor;
};

describe("variance properties", () => {
  it("matches the integer sum of squares formula for populations and samples", async () => {
    await assert(
      property(numbers, (values) => {
        expect(
          Math.abs(variance(values) - exactVariance(values, values.length)),
        ).toBeLessThanOrEqual(tolerance);
        expect(
          Math.abs(
            variance(values, true) - exactVariance(values, values.length - 1),
          ),
        ).toBeLessThanOrEqual(tolerance);
      }),
    );
  });

  it("scales decimals quadratically", async () => {
    await assert(
      property(numbers, nat(2), (values, scale) => {
        const factor = 100 ** scale;
        expect(
          Math.abs(
            variance(values.map((value) => Number(`${value}e-${scale}`))) *
              factor -
              exactVariance(values, values.length),
          ),
        ).toBeLessThanOrEqual(tolerance);
      }),
    );
  });

  // Returns 0 for variance([0, 0.001]), because the squared deviation 2.5e-7
  // prints in exponent notation and is rounded away; 2.5e-7 is expected.
  it.fails("does not lose squared deviations below 1e-6", async () => {
    await assert(
      property(
        integer({ min: 1, max: 999 }),
        integer({ min: 3, max: 6 }),
        (units, scale) => {
          const value = Number(`${units}e-${scale}`);
          expect(variance([0, value]) / value ** 2).toBeCloseTo(0.25, 10);
        },
      ),
      { examples: [[1, 3]] },
    );
  });

  it("is 0 for equal integers and does not change the input", async () => {
    await assert(
      property(
        integer(),
        integer({ min: 2, max: 20 }),
        boolean(),
        (value, length, isSample) => {
          const values = new Array<number>(length).fill(value);
          expect(variance(values, isSample)).toBe(0);
          expect(values).toEqual(new Array<number>(length).fill(value));
        },
      ),
    );
  });

  it("returns NaN for a sample of one value and 0 for a population of one", async () => {
    await assert(
      property(integer(), (value) => {
        expect(variance([value], true)).toBeNaN();
        expect(variance([value])).toBe(0);
      }),
    );
  });
});
