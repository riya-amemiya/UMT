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

// Long division to 120 digits; the appended digit marks a non-zero remainder so
// that parsing the string rounds correctly.
const exactQuotient = (x: [number, number], y: [number, number]) => {
  const numerator = BigInt(x[0]) * 10n ** BigInt(120 + y[1]);
  const denominator = BigInt(y[0]) * 10n ** BigInt(x[1]);
  const sticky = numerator % denominator === 0n ? 0 : 1;
  return Number(`${numerator / denominator}${sticky}e-121`);
};

const decimal = tuple(integer({ min: -999_999, max: 999_999 }), nat(5));
const nonZeroDecimal = decimal.filter(([units]) => units !== 0);

describe("division properties", () => {
  it("has no floating point error in the quotient of decimals", async () => {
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

  it("has no floating point error in the quotient of full-length decimals", async () => {
    const units = integer({ min: 1, max: 2 ** 52 });
    const longDecimal = tuple(units, integer({ min: 1, max: 15 }));
    await assert(
      property(longDecimal, longDecimal, (x, y) => {
        expect(division(toNumber(x), toNumber(y))).toBe(exactQuotient(x, y));
      }),
      {
        examples: [
          [
            [13_158_716_331_236_064, 15],
            [440, 1],
          ],
        ],
      },
    );
  });

  it("stays within rounding error of the native quotient at any magnitude", async () => {
    const magnitude = double({ min: 1e-150, max: 1e150, noNaN: true });
    await assert(
      property(magnitude, magnitude, (x, y) => {
        expect(Math.abs(division(x, y) - x / y)).toBeLessThanOrEqual(
          8 * Number.EPSILON * (x / y),
        );
      }),
      { examples: [[1.5e-7, 1]] },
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

  it("floors the exact quotient of decimals", async () => {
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
