import {
  array,
  assert,
  integer,
  maxSafeInteger,
  nat,
  property,
} from "fast-check";

import { average } from "@/Math/average";

describe("average properties", () => {
  it("equals the rounded quotient of the exact total and the count for integers", async () => {
    await assert(
      property(
        array(integer({ min: -(2 ** 40), max: 2 ** 40 }), { minLength: 1 }),
        (numbers) => {
          let total = 0n;
          for (const value of numbers) {
            total += BigInt(value);
          }
          expect(average(numbers)).toBe(Number(total) / numbers.length);
        },
      ),
    );
  });

  it("equals the correctly rounded exact mean of decimals", async () => {
    await assert(
      property(
        array(integer({ min: -9_999_999, max: 9_999_999 }), { minLength: 1 }),
        nat(6),
        (units, scale) => {
          let total = 0;
          for (const value of units) {
            total += value;
          }
          expect(
            average(units.map((value) => Number(`${value}e-${scale}`))),
          ).toBe(total / (units.length * 10 ** scale));
        },
      ),
    );
  });

  it("returns the value of a constant integer array", async () => {
    await assert(
      property(
        maxSafeInteger(),
        integer({ min: 1, max: 2 }),
        (value, length) => {
          expect(average(new Array<number>(length).fill(value))).toBe(value);
        },
      ),
    );
  });

  it("returns the only element of a single decimal", async () => {
    await assert(
      property(integer(), nat(6), (units, scale) => {
        const value = Number(`${units}e-${scale}`);
        expect(average([value])).toBe(value);
      }),
      { examples: [[3, 1]] },
    );
  });

  it("averages numbers below 1e-6", async () => {
    await assert(
      property(
        integer({ min: 1, max: 99 }),
        integer({ min: 7, max: 12 }),
        (units, scale) => {
          const value = Number(`${units}e-${scale}`);
          expect(Math.abs(average([value, value]) - value)).toBeLessThanOrEqual(
            4 * Number.EPSILON * value,
          );
        },
      ),
      { examples: [[15, 8]] },
    );
  });
});
