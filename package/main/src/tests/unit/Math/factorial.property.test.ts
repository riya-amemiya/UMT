import { assert, double, integer, nat, property } from "fast-check";

import { factorial } from "@/Math/factorial";

const exactFactorial = (x: number) => {
  let result = 1n;
  for (let factor = 2n; factor <= BigInt(x); factor++) {
    result *= factor;
  }
  return result;
};

describe("factorial properties", () => {
  it("is exact while the result is a safe integer", async () => {
    await assert(
      property(nat(18), (x) => {
        expect(factorial(x)).toBe(Number(exactFactorial(x)));
      }),
    );
  });

  it("stays within accumulated rounding error up to the largest finite result", async () => {
    await assert(
      property(integer({ min: 19, max: 170 }), (x) => {
        const expected = Number(exactFactorial(x));
        expect(Math.abs(factorial(x) - expected)).toBeLessThanOrEqual(
          x * Number.EPSILON * expected,
        );
      }),
    );
  });

  it("overflows to Infinity above 170", async () => {
    await assert(
      property(integer({ min: 171, max: 5000 }), (x) => {
        expect(factorial(x)).toBe(Number.POSITIVE_INFINITY);
      }),
    );
  });

  it("ignores the fractional part and returns 1 below 2", async () => {
    await assert(
      property(double({ min: -1000, max: 170, noNaN: true }), (x) => {
        expect(factorial(x)).toBe(factorial(Math.max(0, Math.floor(x))));
        expect(factorial(Math.min(x, 1.5))).toBe(1);
      }),
    );
  });
});
