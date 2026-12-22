import {
  assert,
  constantFrom,
  double,
  integer,
  maxSafeInteger,
  nat,
  property,
  tuple,
} from "fast-check";

import { division } from "@/Math/division";

const toNumber = ([units, scale]: [number, number]) =>
  Number(`${units}e-${scale}`);

// Long division to 40 digits; the appended digit marks a non-zero remainder so
// that parsing the string rounds correctly.
const exactQuotient = (x: [number, number], y: [number, number]) => {
  const numerator = BigInt(x[0]) * 10n ** BigInt(40 + y[1]);
  const denominator = BigInt(y[0]) * 10n ** BigInt(x[1]);
  const sticky = numerator % denominator === 0n ? 0 : 1;
  return Number(`${numerator / denominator}${sticky}e-41`);
};

const decimal = tuple(integer({ min: -999_999, max: 999_999 }), nat(5));
const nonZeroDecimal = decimal.filter(([units]) => units !== 0);

describe("division properties", () => {
  it("stays within a few rounding errors of the exact quotient", async () => {
    await assert(
      property(decimal, nonZeroDecimal, (x, y) => {
        const expected = exactQuotient(x, y);
        expect(
          Math.abs(division(toNumber(x), toNumber(y)) - expected),
        ).toBeLessThanOrEqual(4 * Number.EPSILON * Math.abs(expected));
      }),
    );
  });

  // Returns 0.30000000000000004 for division(0.3, 1) and 28.000000000000004
  // for division(7, 0.25), although the native operator returns 0.3 and 28.
  it.fails("has no floating point error in the quotient of decimals", async () => {
    await assert(
      property(decimal, nonZeroDecimal, (x, y) => {
        expect(division(toNumber(x), toNumber(y)) + 0).toBe(
          exactQuotient(x, y),
        );
      }),
      {
        examples: [
          [
            [3, 1],
            [1, 0],
          ],
        ],
      },
    );
  });

  // Returns 1.5e-10 for division(1.5e-7, 1).
  it.fails("divides numbers that print in exponent notation", async () => {
    await assert(
      property(double({ min: 1e-20, max: 1e-6, noNaN: true }), (x) => {
        expect(Math.abs(division(x, 1) - x)).toBeLessThanOrEqual(
          4 * Number.EPSILON * x,
        );
      }),
      { examples: [[1.5e-7]] },
    );
  });

  it("splits integers into a truncated quotient and the remainder of the absolute values", async () => {
    await assert(
      property(
        maxSafeInteger(),
        maxSafeInteger().filter((y) => y !== 0),
        (x, y) => {
          const [quotient, remainder] = division(x, y, false);
          expect(quotient + 0).toBe(Number(BigInt(x) / BigInt(y)));
          expect(remainder).toBe(Math.abs(x) % Math.abs(y));
        },
      ),
    );
  });

  // Returns 115 for division(29, 0.25, false), because 29 / 25 * 100 is
  // 115.99999999999999 before flooring; 116 is expected.
  it.fails("floors the exact quotient of decimals", async () => {
    await assert(
      property(
        nat(999_999),
        nat(5),
        integer({ min: 1, max: 999_999 }),
        nat(5),
        (x, xScale, y, yScale) => {
          const [quotient] = division(
            toNumber([x, xScale]),
            toNumber([y, yScale]),
            false,
          );
          expect(quotient).toBe(
            Number(
              (BigInt(x) * 10n ** BigInt(yScale)) /
                (BigInt(y) * 10n ** BigInt(xScale)),
            ),
          );
        },
      ),
      { examples: [[29, 0, 25, 2]] },
    );
  });

  it("returns NaN for a zero divisor", async () => {
    await assert(
      property(double(), constantFrom(0, -0), (x, zero) => {
        expect(division(x, zero)).toBeNaN();
        expect(division(x, zero, false)).toEqual([Number.NaN, Number.NaN]);
      }),
    );
  });
});
