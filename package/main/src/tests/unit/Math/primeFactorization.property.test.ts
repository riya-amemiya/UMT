import { array, assert, constantFrom, integer, property } from "fast-check";

import { factorize } from "@/Math/factorize";
import { primeFactorization } from "@/Math/primeFactorization";

describe("primeFactorization properties", () => {
  it("counts the primes a number was built from in ascending order", async () => {
    await assert(
      property(
        array(constantFrom(2, 3, 5, 7, 11, 13, 101, 997), { maxLength: 5 }),
        (primes) => {
          let product = 1;
          for (const prime of primes) {
            product *= prime;
          }
          expect(primeFactorization(product)).toEqual(
            [...new Set(primes)]
              .toSorted((a, b) => a - b)
              .map((number) => ({
                number,
                count: primes.filter((prime) => prime === number).length,
              })),
          );
        },
      ),
    );
  });

  it("expands to the flat list returned by factorize", async () => {
    await assert(
      property(integer({ min: 2, max: 0x7f_ff_ff_ff }), (x) => {
        expect(
          primeFactorization(x).flatMap(({ number, count }) =>
            new Array<number>(count).fill(number),
          ),
        ).toEqual(factorize(x));
      }),
    );
  });

  it("returns no factors for numbers below 2", async () => {
    await assert(
      property(integer({ max: 1 }), (x) => {
        expect(primeFactorization(x)).toEqual([]);
      }),
    );
  });
});
