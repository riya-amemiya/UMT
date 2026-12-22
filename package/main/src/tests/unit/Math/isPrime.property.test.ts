import {
  assert,
  constantFrom,
  double,
  integer,
  nat,
  oneof,
  property,
} from "fast-check";

import { isPrime } from "@/Math/isPrime";

describe("isPrime properties", () => {
  it("accepts exactly the numbers with two divisors", async () => {
    await assert(
      property(nat(5000), (n) => {
        let divisors = 0;
        for (let divisor = 1; divisor <= n; divisor++) {
          if (n % divisor === 0) {
            divisors++;
          }
        }
        expect(isPrime(n)).toBe(divisors === 2);
      }),
    );
  });

  it("rejects every product of two integers above one", async () => {
    await assert(
      property(
        integer({ min: 2, max: 100_000 }),
        integer({ min: 2, max: 100_000 }),
        (x, y) => {
          expect(isPrime(x * y)).toBe(false);
        },
      ),
    );
  });

  it("finds a prime between n and 2n", async () => {
    await assert(
      property(integer({ min: 1, max: 1_000_000_000 }), (n) => {
        let candidate = n + 1;
        while (candidate < 2 * n && !isPrime(candidate)) {
          candidate++;
        }
        expect(isPrime(candidate)).toBe(true);
      }),
    );
  });

  it("rejects numbers below 2, fractions and non-finite numbers", async () => {
    await assert(
      property(
        oneof(
          integer({ max: 1 }),
          double({ noInteger: true }),
          constantFrom(
            Number.NaN,
            Number.POSITIVE_INFINITY,
            Number.NEGATIVE_INFINITY,
          ),
        ),
        (n) => {
          expect(isPrime(n)).toBe(false);
        },
      ),
    );
  });
});
