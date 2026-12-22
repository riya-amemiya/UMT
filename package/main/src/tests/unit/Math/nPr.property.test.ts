import { assert, integer, nat, property } from "fast-check";

import { factorial } from "@/Math/factorial";
import { nCr } from "@/Math/nCr";
import { nPr } from "@/Math/nPr";

const exactPermutations = (n: number, r: number) => {
  let result = 1n;
  for (let factor = n - r + 1; factor <= n; factor++) {
    result *= BigInt(factor);
  }
  return Number(result);
};

describe("nPr properties", () => {
  it("is exact while the result is a safe integer", async () => {
    await assert(
      property(
        nat(18).chain((n) => nat(n).map((r) => ({ n, r }))),
        ({ n, r }) => {
          expect(nPr(n, r)).toBe(exactPermutations(n, r));
          expect(nPr(n, r)).toBe(nCr(n, r) * factorial(r));
        },
      ),
    );
  });

  it("stays within accumulated rounding error for every finite result", async () => {
    await assert(
      property(
        nat(170).chain((n) => nat(n).map((r) => ({ n, r }))),
        ({ n, r }) => {
          const expected = exactPermutations(n, r);
          expect(Math.abs(nPr(n, r) - expected)).toBeLessThanOrEqual(
            (r + 1) * Number.EPSILON * expected,
          );
        },
      ),
    );
  });

  it("returns NaN for negative arguments or more items than available", async () => {
    await assert(
      property(nat(), integer({ min: 1 }), (n, excess) => {
        expect(nPr(n, n + excess)).toBeNaN();
        expect(nPr(n, -excess)).toBeNaN();
        expect(nPr(-excess, n)).toBeNaN();
      }),
    );
  });
});
