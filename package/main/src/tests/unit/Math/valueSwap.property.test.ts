import { assert, double, property } from "fast-check";

import { valueSwap } from "@/Math/valueSwap";

const number = double({ noNaN: true });

describe("valueSwap properties", () => {
  it("returns both numbers in ascending order", async () => {
    await assert(
      property(number, number, (x, y) => {
        const [smaller, larger] = valueSwap(x, y);
        expect(smaller).toBeLessThanOrEqual(larger);
        expect(
          (Object.is(smaller, x) && Object.is(larger, y)) ||
            (Object.is(smaller, y) && Object.is(larger, x)),
        ).toBe(true);
      }),
    );
  });

  it("does not depend on the argument order", async () => {
    await assert(
      property(number, number, (x, y) => {
        const [smaller, larger] = valueSwap(x, y);
        const [otherSmaller, otherLarger] = valueSwap(y, x);
        expect(smaller === otherSmaller && larger === otherLarger).toBe(true);
      }),
    );
  });
});
