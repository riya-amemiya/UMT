import { assert, double, integer, nat, oneof, property } from "fast-check";

import { isPrimeNumber } from "@/Validate/isPrimeNumber";

const hasDivisor = (value: number) => {
  for (let divisor = 2; divisor * divisor <= value; divisor++) {
    if (value % divisor === 0) {
      return true;
    }
  }
  return false;
};

describe("isPrimeNumber properties", () => {
  it("agrees with trial division by every smaller integer", async () => {
    await assert(
      property(
        oneof(
          integer({ min: -10, max: 200 }),
          nat(10_000_000),
          nat(10_000_000).map((value) => value * 6 + 1),
          nat(10_000_000).map((value) => value * 6 + 5),
        ),
        (value) => {
          expect(isPrimeNumber(value)).toBe(value >= 2 && !hasDivisor(value));
        },
      ),
    );
  });

  it("rejects every product of two integers above one", async () => {
    await assert(
      property(
        integer({ min: 2, max: 100_000 }),
        integer({ min: 2, max: 100_000 }),
        (first, second) => {
          expect(isPrimeNumber(first * second)).toBe(false);
          expect(isPrimeNumber(first * first)).toBe(false);
        },
      ),
    );
  });

  it("rejects numbers below two and numbers that are not integers", async () => {
    await assert(
      property(
        double().filter((value) => !Number.isInteger(value)),
        double({ max: 2, maxExcluded: true, noNaN: true }),
        (fraction, small) => {
          expect(isPrimeNumber(fraction)).toBe(false);
          expect(isPrimeNumber(small)).toBe(false);
        },
      ),
    );
  });
});
