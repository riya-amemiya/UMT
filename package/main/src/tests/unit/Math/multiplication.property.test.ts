import {
  array,
  assert,
  double,
  integer,
  maxSafeInteger,
  nat,
  property,
  tuple,
} from "fast-check";

import { multiplication } from "@/Math/multiplication";

const toNumber = ([units, scale]: [number, number]) =>
  Number(`${units}e-${scale}`);

const exactProduct = (decimals: [number, number][]) => {
  let units = 1n;
  let scale = 0;
  for (const [factorUnits, factorScale] of decimals) {
    units *= BigInt(factorUnits);
    scale += factorScale;
  }
  return Number(`${units}e-${scale}`);
};

describe("multiplication properties", () => {
  it("returns the exact decimal product", async () => {
    await assert(
      property(
        array(tuple(integer({ min: -9999, max: 9999 }), nat(5)), {
          maxLength: 3,
        }),
        (decimals) => {
          // Adding 0 turns -0 into 0, which the decimal model cannot express.
          expect(
            multiplication(...decimals.map((value) => toNumber(value))) + 0,
          ).toBe(exactProduct(decimals));
        },
      ),
    );
  });

  // Returns 3e-10 for multiplication(1.5e-7, 2), because the exponent of
  // "1.5e-7" is counted as decimal places; 3e-7 is expected.
  it.fails("returns the exact decimal product of numbers below 1e-6", async () => {
    await assert(
      property(
        integer({ min: 1, max: 99 }),
        integer({ min: 0, max: 12 }),
        integer({ min: 1, max: 99 }),
        (units, scale, factor) => {
          expect(multiplication(toNumber([units, scale]), factor)).toBe(
            exactProduct([
              [units, scale],
              [factor, 0],
            ]),
          );
        },
      ),
      { examples: [[15, 8, 2]] },
    );
  });

  it("stays within rounding error of the native product for long fractions", async () => {
    const plainDouble = double({ min: 1e-6, max: 1e6, noNaN: true });
    await assert(
      property(plainDouble, plainDouble, (x, y) => {
        expect(Math.abs(multiplication(x, -y) + x * y)).toBeLessThanOrEqual(
          8 * Number.EPSILON * x * y,
        );
      }),
    );
  });

  it("keeps a safe integer unchanged when multiplied by one", async () => {
    await assert(
      property(maxSafeInteger(), (value) => {
        expect(multiplication(value, 1)).toBe(value);
        expect(multiplication(1, value)).toBe(value);
      }),
    );
  });
});
