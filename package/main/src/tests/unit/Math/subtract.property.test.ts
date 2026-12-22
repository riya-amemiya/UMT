import { array, assert, integer, nat, property, tuple } from "fast-check";

import { addition } from "@/Math/addition";
import { subtract } from "@/Math/subtract";

const toNumber = ([units, scale]: [number, number]) =>
  Number(`${units}e-${scale}`);

const exactDifference = (
  [units, scale]: [number, number],
  subtrahends: [number, number][],
) => {
  let total = BigInt(units) * 10n ** BigInt(20 - scale);
  for (const [subtrahendUnits, subtrahendScale] of subtrahends) {
    total -= BigInt(subtrahendUnits) * 10n ** BigInt(20 - subtrahendScale);
  }
  return Number(`${total}e-20`);
};

const plainDecimal = tuple(integer({ min: -99_999, max: 99_999 }), nat(5));

describe("subtract properties", () => {
  it("returns the exact decimal difference of numbers with up to five decimals", async () => {
    await assert(
      property(
        plainDecimal,
        array(plainDecimal, { maxLength: 8 }),
        (minuend, subtrahends) => {
          expect(
            subtract(
              toNumber(minuend),
              ...subtrahends.map((value) => toNumber(value)),
            ),
          ).toBe(exactDifference(minuend, subtrahends));
        },
      ),
    );
  });

  // Returns 1 for subtract(1, 1.5e-7) and 1.5e-10 for subtract(1.5e-7, 0),
  // because the exponent of "1.5e-7" is miscounted as decimal places.
  it.fails("returns the exact decimal difference of numbers below 1e-6", async () => {
    const smallDecimal = tuple(integer({ min: -99, max: 99 }), nat(12));
    await assert(
      property(smallDecimal, array(smallDecimal), (minuend, subtrahends) => {
        expect(
          subtract(
            toNumber(minuend),
            ...subtrahends.map((value) => toNumber(value)),
          ),
        ).toBe(exactDifference(minuend, subtrahends));
      }),
      { examples: [[[1, 0], [[15, 8]]]] },
    );
  });

  it("is undone by addition", async () => {
    await assert(
      property(plainDecimal, plainDecimal, (minuend, subtrahend) => {
        const x = toNumber(minuend);
        const y = toNumber(subtrahend);
        expect(addition(subtract(x, y), y)).toBe(x);
      }),
    );
  });
});
