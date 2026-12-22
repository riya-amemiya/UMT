import { assert, maxSafeInteger, property } from "fast-check";

import { quotient } from "@/Math/quotient";

const divisor = maxSafeInteger().filter((y) => y !== 0);

describe("quotient properties", () => {
  it("returns the truncated quotient and the remainder of exact integer division", async () => {
    await assert(
      property(maxSafeInteger(), divisor, (x, y) => {
        const [whole, remainder] = quotient(x, y);
        expect(whole + 0).toBe(Number(BigInt(x) / BigInt(y)));
        expect(remainder).toBe(Number(BigInt(x) % BigInt(y)));
      }),
    );
  });

  it("rebuilds the dividend with a remainder smaller than the divisor", async () => {
    await assert(
      property(maxSafeInteger(), divisor, (x, y) => {
        const [whole, remainder] = quotient(x, y);
        expect(whole * y + remainder).toBe(x);
        expect(Math.abs(remainder)).toBeLessThan(Math.abs(y));
      }),
    );
  });
});
