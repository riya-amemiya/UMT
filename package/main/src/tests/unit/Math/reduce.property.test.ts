import { assert, integer, maxSafeInteger, property } from "fast-check";

import { reduce } from "@/Math/reduce";

const denominator = maxSafeInteger().filter((y) => y !== 0);

describe("reduce properties", () => {
  it("keeps the value of the fraction and makes the denominator positive", async () => {
    await assert(
      property(maxSafeInteger(), denominator, (x, y) => {
        const reduced = reduce(x, y);
        expect(BigInt(reduced.x) * BigInt(y)).toBe(
          BigInt(x) * BigInt(reduced.y),
        );
        expect(reduced.y).toBeGreaterThan(0);
      }),
    );
  });

  it("returns lowest terms and the factor that was removed", async () => {
    await assert(
      property(
        integer({ min: 1, max: 1_000_000 }),
        integer({ min: 1, max: 1_000_000 }),
        integer({ min: 1, max: 1_000_000 }),
        (x, y, factor) => {
          const lowest = reduce(x, y);
          expect(reduce(lowest.x, lowest.y)).toEqual({
            x: lowest.x,
            y: lowest.y,
            gcd: 1,
          });
          expect(reduce(x * factor, y * factor)).toEqual({
            x: lowest.x,
            y: lowest.y,
            gcd: (lowest.gcd ?? Number.NaN) * factor,
          });
        },
      ),
    );
  });

  it("returns NaN parts for a zero denominator", async () => {
    await assert(
      property(maxSafeInteger(), (x) => {
        expect(reduce(x, 0)).toEqual({ x: Number.NaN, y: Number.NaN });
      }),
    );
  });
});
