import { assert, integer, nat, property } from "fast-check";

import { nCr } from "@/Math/nCr";

const exactCombinations = (n: number, r: number) => {
  let result = 1n;
  for (let index = 1; index <= r; index++) {
    result = (result * BigInt(n - r + index)) / BigInt(index);
  }
  return result;
};

const sizes = nat(1029).chain((n) => nat(n).map((r) => ({ n, r })));

describe("nCr properties", () => {
  it("is exact while the result is well inside the safe integers", async () => {
    await assert(
      property(
        nat(50).chain((n) => nat(n).map((r) => ({ n, r }))),
        ({ n, r }) => {
          expect(nCr(n, r)).toBe(Number(exactCombinations(n, r)));
        },
      ),
    );
  });

  it("stays finite and within accumulated rounding error for every finite result", async () => {
    await assert(
      property(sizes, ({ n, r }) => {
        const expected = Number(exactCombinations(n, r));
        expect(Math.abs(nCr(n, r) - expected)).toBeLessThanOrEqual(
          (n + 1) * Number.EPSILON * expected,
        );
      }),
    );
  });

  it("is symmetric in the chosen and the remaining items", async () => {
    await assert(
      property(sizes, ({ n, r }) => {
        expect(nCr(n, r)).toBe(nCr(n, n - r));
      }),
    );
  });

  it("follows Pascal's rule", async () => {
    await assert(
      property(
        integer({ min: 1, max: 50 }).chain((n) =>
          integer({ min: 1, max: n }).map((r) => ({ n, r })),
        ),
        ({ n, r }) => {
          expect(nCr(n + 1, r)).toBe(nCr(n, r - 1) + nCr(n, r));
        },
      ),
    );
  });

  it("returns NaN for negative arguments or more items than available", async () => {
    await assert(
      property(nat(), integer({ min: 1 }), (n, excess) => {
        expect(nCr(n, n + excess)).toBeNaN();
        expect(nCr(n, -excess)).toBeNaN();
        expect(nCr(-excess, n)).toBeNaN();
      }),
    );
  });
});
