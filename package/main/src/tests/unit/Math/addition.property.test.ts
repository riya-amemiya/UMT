import {
  array,
  assert,
  constantFrom,
  integer,
  maxSafeInteger,
  nat,
  property,
  tuple,
} from "fast-check";

import { addition } from "@/Math/addition";

const toNumber = ([units, scale]: [number, number]) =>
  Number(`${units}e-${scale}`);

const exactSum = (decimals: [number, number][]) => {
  let total = 0n;
  for (const [units, scale] of decimals) {
    total += BigInt(units) * 10n ** BigInt(20 - scale);
  }
  return Number(`${total}e-20`);
};

const plainDecimal = tuple(
  integer({ min: -99_999_999, max: 99_999_999 }),
  nat(6),
);

describe("addition properties", () => {
  it("returns the exact decimal sum of numbers with up to six decimals", async () => {
    await assert(
      property(array(plainDecimal), (decimals) => {
        expect(addition(...decimals.map((value) => toNumber(value)))).toBe(
          exactSum(decimals),
        );
      }),
    );
  });

  // Returns 0.1 for addition(0.1, 1e-7), because numbers below 1e-6 print as
  // "1e-7" and their decimal places are not counted; 0.1000001 is expected.
  it.fails("returns the exact decimal sum of numbers below 1e-6", async () => {
    await assert(
      property(
        array(tuple(integer({ min: -99, max: 99 }), nat(12))),
        (decimals) => {
          expect(addition(...decimals.map((value) => toNumber(value)))).toBe(
            exactSum(decimals),
          );
        },
      ),
      {
        examples: [
          [
            [
              [1, 1],
              [1, 7],
            ],
          ],
        ],
      },
    );
  });

  it("adds two safe integers like the native operator", async () => {
    await assert(
      property(maxSafeInteger(), maxSafeInteger(), (x, y) => {
        expect(addition(x, y)).toBe(Number(BigInt(x) + BigInt(y)));
      }),
    );
  });

  it("propagates non-finite operands", async () => {
    await assert(
      property(
        plainDecimal,
        constantFrom(
          Number.NaN,
          Number.POSITIVE_INFINITY,
          Number.NEGATIVE_INFINITY,
        ),
        (decimal, special) => {
          expect(addition(toNumber(decimal), special)).toBe(special);
          expect(addition(special, toNumber(decimal), -special)).toBeNaN();
        },
      ),
    );
  });
});
