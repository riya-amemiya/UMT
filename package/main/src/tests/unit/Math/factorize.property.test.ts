import { array, assert, constantFrom, integer, property } from "fast-check";

import { factorize } from "@/Math/factorize";

const hasDivisor = (n: number) => {
  for (let divisor = 2; divisor * divisor <= n; divisor++) {
    if (n % divisor === 0) {
      return true;
    }
  }
  return false;
};

describe("factorize properties", () => {
  it("recovers the primes a number was built from in ascending order", async () => {
    await assert(
      property(
        array(constantFrom(2, 3, 5, 7, 11, 13, 101, 997), { maxLength: 5 }),
        (primes) => {
          let product = 1;
          for (const prime of primes) {
            product *= prime;
          }
          expect(factorize(product)).toEqual(primes.toSorted((a, b) => a - b));
        },
      ),
    );
  });

  it("returns primes whose product is the absolute value", async () => {
    await assert(
      property(
        integer().filter((n) => n !== 0),
        (n) => {
          let product = 1;
          for (const factor of factorize(n)) {
            expect(factor).toBeGreaterThan(1);
            expect(hasDivisor(factor)).toBe(false);
            product *= factor;
          }
          expect(product).toBe(Math.abs(n));
        },
      ),
    );
  });

  it("returns no factors for -1, 0 and 1", async () => {
    await assert(
      property(integer({ min: -1, max: 1 }), (n) => {
        expect(factorize(n)).toEqual([]);
      }),
    );
  });
});
