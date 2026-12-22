import { assert, integer, nat, property } from "fast-check";

import { nHr } from "@/Math/nHr";

const countMultisets = (n: number, r: number) => {
  const ways = new Array<number>(r + 1).fill(0);
  ways[0] = 1;
  for (let item = 0; item < n; item++) {
    for (let chosen = 1; chosen <= r; chosen++) {
      ways[chosen] += ways[chosen - 1];
    }
  }
  return ways[r];
};

const size = integer({ min: 1, max: 25 });

describe("nHr properties", () => {
  it("counts the multisets of r items from n kinds", async () => {
    await assert(
      property(size, size, (n, r) => {
        expect(nHr(n, r)).toBe(countMultisets(n, r));
      }),
    );
  });

  it("has one choice from a single kind and n choices of a single item", async () => {
    await assert(
      property(integer({ min: 1, max: 1_000_000 }), (count) => {
        expect(nHr(1, count)).toBe(1);
        expect(nHr(count, 1)).toBe(count);
      }),
    );
  });

  it("returns NaN when either argument is not positive", async () => {
    await assert(
      property(integer(), nat(), (value, distance) => {
        expect(nHr(value, -distance)).toBeNaN();
        expect(nHr(-distance, value)).toBeNaN();
      }),
    );
  });
});
