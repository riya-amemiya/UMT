import { assert, integer, nat, property } from "fast-check";

import { linearCongruentialGenerator } from "@/Math/linearCongruentialGenerator";

describe("linearCongruentialGenerator properties", () => {
  it("matches exact modular arithmetic for every 32-bit seed", async () => {
    await assert(
      property(nat(0xff_ff_ff_ff), (seed) => {
        expect(linearCongruentialGenerator(seed)).toBe(
          Number(
            BigInt.asUintN(32, 1_664_525n * BigInt(seed) + 1_013_904_223n),
          ),
        );
      }),
    );
  });

  it("returns an integer from 0 up to but excluding the maximum", async () => {
    await assert(
      property(
        nat(),
        integer({ min: 1, max: 0x7f_ff_ff_ff }),
        nat(1_000_000),
        nat(),
        (seed, max, multiplier, increment) => {
          const result = linearCongruentialGenerator(
            seed,
            max,
            multiplier,
            increment,
          );
          expect(Number.isInteger(result)).toBe(true);
          expect(result).toBeGreaterThanOrEqual(0);
          expect(result).toBeLessThan(max);
        },
      ),
    );
  });

  it("depends only on the seed modulo the maximum", async () => {
    await assert(
      property(
        nat(10_000),
        integer({ min: 1, max: 10_000 }),
        nat(10_000),
        nat(10_000),
        nat(1000),
        (seed, max, multiplier, increment, cycles) => {
          expect(
            linearCongruentialGenerator(
              seed + cycles * max,
              max,
              multiplier,
              increment,
            ),
          ).toBe(linearCongruentialGenerator(seed, max, multiplier, increment));
        },
      ),
    );
  });
});
