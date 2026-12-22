import { array, assert, integer, nat, property, tuple } from "fast-check";

import { lcm } from "@/Math/lcm";

const toNumber = ([units, scale]: [number, number]) =>
  Number(`${units}e-${scale}`);

const exactLcm = (values: bigint[]) => {
  let result = 1n;
  for (const value of values) {
    const absolute = value < 0n ? -value : value;
    let divisor = result;
    let other = absolute;
    while (other !== 0n) {
      [divisor, other] = [other, divisor % other];
    }
    result = (result / divisor) * absolute;
  }
  return result;
};

const nonZeroInteger = integer({ min: -9999, max: 9999 }).filter(
  (value) => value !== 0,
);
const nonZeroDecimal = tuple(nonZeroInteger, nat(4));

describe("lcm properties", () => {
  it("returns the exact least common multiple of integers", async () => {
    await assert(
      property(
        nonZeroInteger,
        nonZeroInteger,
        array(integer({ min: 1, max: 999 }), { maxLength: 2 }),
        (x, y, rest) => {
          expect(lcm(x, y, ...rest)).toBe(
            Number(exactLcm([x, y, ...rest].map((value) => BigInt(value)))),
          );
        },
      ),
    );
  });

  it("stays within rounding error of the exact least common multiple of two decimals", async () => {
    await assert(
      property(nonZeroDecimal, nonZeroDecimal, (x, y) => {
        const expected = Number(
          `${exactLcm(
            [x, y].map(
              ([units, scale]) => BigInt(units) * 10n ** BigInt(4 - scale),
            ),
          )}e-4`,
        );
        expect(
          Math.abs(lcm(toNumber(x), toNumber(y)) - expected),
        ).toBeLessThanOrEqual(8 * Number.EPSILON * expected);
      }),
    );
  });

  // Returns 203.00000000000003 for lcm(7, 7.25), because division(7, 0.25)
  // returns 28.000000000000004; 203 is expected.
  it.fails("returns the exact least common multiple of two decimals", async () => {
    await assert(
      property(nonZeroDecimal, nonZeroDecimal, (x, y) => {
        expect(lcm(toNumber(x), toNumber(y))).toBe(
          Number(
            `${exactLcm(
              [x, y].map(
                ([units, scale]) => BigInt(units) * 10n ** BigInt(4 - scale),
              ),
            )}e-4`,
          ),
        );
      }),
      {
        examples: [
          [
            [7, 0],
            [725, 2],
          ],
        ],
      },
    );
  });

  it("returns 0 when any number is 0", async () => {
    const values = array(integer({ min: -999, max: 999 }), {
      minLength: 1,
      maxLength: 4,
    });
    await assert(
      property(values, nat(4), (others, position) => {
        const [x, y, ...rest] = others.toSpliced(position, 0, 0);
        expect(lcm(x, y, ...rest) + 0).toBe(0);
      }),
    );
  });
});
