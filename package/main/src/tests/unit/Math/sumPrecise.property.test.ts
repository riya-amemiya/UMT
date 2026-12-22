import {
  array,
  assert,
  constantFrom,
  double,
  integer,
  maxSafeInteger,
  property,
  tuple,
} from "fast-check";

import { sumPrecise } from "@/Math/sumPrecise";

describe("sumPrecise properties", () => {
  it("stays within one rounding error of the exact sum plus a second-order term", async () => {
    await assert(
      property(
        array(tuple(maxSafeInteger(), integer({ min: -60, max: 60 }))),
        (terms) => {
          let exact = 0n;
          let magnitude = 0;
          for (const [significand, exponent] of terms) {
            exact += BigInt(significand) << BigInt(exponent + 60);
            magnitude += Math.abs(significand) * 2 ** exponent;
          }
          const sum = sumPrecise(
            terms.map(([significand, exponent]) => significand * 2 ** exponent),
          );
          // Every term and the sum are multiples of 2 ** -60.
          const error = Number(BigInt(sum * 2 ** 60) - exact) / 2 ** 60;
          expect(Math.abs(error)).toBeLessThanOrEqual(
            Number.EPSILON * Math.abs(sum) +
              (terms.length * Number.EPSILON) ** 2 * magnitude,
          );
        },
      ),
    );
  });

  it("keeps small integers next to large numbers that cancel out", async () => {
    await assert(
      property(
        array(integer({ min: -1_000_000, max: 1_000_000 })),
        integer({ min: 60, max: 1000 }),
        constantFrom(1, -1),
        (values, exponent, sign) => {
          let expected = 0;
          for (const value of values) {
            expected += value;
          }
          const large = sign * 2 ** exponent;
          expect(sumPrecise([large, ...values, -large])).toBe(expected);
        },
      ),
    );
  });

  it("returns the element of a one-element array", async () => {
    await assert(
      property(double({ noNaN: true, noDefaultInfinity: true }), (value) => {
        expect(sumPrecise([value])).toBe(value + 0);
      }),
    );
  });

  // Returns NaN for sumPrecise([Infinity]), because the compensation term
  // becomes Infinity - Infinity; Infinity is expected.
  it.fails("returns the infinity contained in an otherwise finite array", async () => {
    await assert(
      property(
        array(integer()),
        constantFrom(Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY),
        (values, infinity) => {
          expect(sumPrecise([...values, infinity])).toBe(infinity);
        },
      ),
      { examples: [[[], Number.POSITIVE_INFINITY]] },
    );
  });
});
