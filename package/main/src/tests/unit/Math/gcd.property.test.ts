import {
  array,
  assert,
  integer,
  maxSafeInteger,
  nat,
  property,
  tuple,
} from "fast-check";

import { gcd } from "@/Math/gcd";

const toNumber = ([units, scale]: [number, number]) =>
  Number(`${units}e-${scale}`);

const exactGcd = (values: bigint[]) => {
  let result = 0n;
  for (const value of values) {
    let other = value < 0n ? -value : value;
    while (other !== 0n) {
      [result, other] = [other, result % other];
    }
  }
  return result;
};

const nonZeroDecimal = tuple(
  integer({ min: -999_999, max: 999_999 }).filter((units) => units !== 0),
  nat(6),
);

describe("gcd properties", () => {
  it("returns the exact greatest common divisor of decimals", async () => {
    await assert(
      property(
        nonZeroDecimal,
        nonZeroDecimal,
        array(tuple(integer({ min: -999_999, max: 999_999 }), nat(6))),
        (x, y, rest) => {
          const expected = exactGcd(
            [x, y, ...rest].map(
              ([units, scale]) => BigInt(units) * 10n ** BigInt(6 - scale),
            ),
          );
          expect(
            gcd(
              toNumber(x),
              toNumber(y),
              ...rest.map((value) => toNumber(value)),
            ),
          ).toBe(Number(`${expected}e-6`));
        },
      ),
    );
  });

  // Returns 0 for gcd(1e-7, 2e-7), because neither "1e-7" nor "2e-7" contains a
  // decimal point and both are rounded to 0; 1e-7 is expected.
  it.fails("returns the greatest common divisor of numbers below 1e-6", async () => {
    await assert(
      property(
        integer({ min: 1, max: 999 }),
        integer({ min: 1, max: 999 }),
        nat(12),
        (x, y, scale) => {
          expect(gcd(toNumber([x, scale]), toNumber([y, scale]))).toBe(
            Number(`${exactGcd([BigInt(x), BigInt(y)])}e-${scale}`),
          );
        },
      ),
      { examples: [[1, 2, 7]] },
    );
  });

  it("matches the Euclidean algorithm on safe integers", async () => {
    const nonZero = maxSafeInteger().filter((value) => value !== 0);
    await assert(
      property(nonZero, nonZero, array(maxSafeInteger()), (x, y, rest) => {
        expect(gcd(x, y, ...rest)).toBe(
          Number(exactGcd([x, y, ...rest].map((value) => BigInt(value)))),
        );
      }),
    );
  });

  it("returns the other absolute value when one of two integers is zero", async () => {
    await assert(
      property(maxSafeInteger(), (value) => {
        expect(gcd(value, 0)).toBe(Math.abs(value));
        expect(gcd(0, value)).toBe(Math.abs(value));
      }),
    );
  });
});
