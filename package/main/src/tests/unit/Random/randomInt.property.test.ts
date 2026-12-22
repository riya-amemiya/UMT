import { assert, double, integer, maxSafeInteger, property } from "fast-check";

import { randomInt } from "@/Random/randomInt";

const source = double({ min: 0, max: 1, maxExcluded: true, noNaN: true });

describe("randomInt properties", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("gives every integer of the interval the same share of an even source", async () => {
    await assert(
      property(integer(), integer({ min: 1, max: 100 }), (min, count) => {
        const results = Array.from({ length: count }, (_, index) => {
          vi.spyOn(Math, "random").mockReturnValue((index + 0.5) / count);
          return randomInt(min, min + count - 1);
        });
        expect(results).toEqual(
          Array.from({ length: count }, (_, index) => min + index),
        );
      }),
    );
  });

  it("returns an integer within any safe integer bounds", async () => {
    await assert(
      property(
        maxSafeInteger(),
        maxSafeInteger(),
        source,
        (left, right, random) => {
          vi.spyOn(Math, "random").mockReturnValue(random);
          const min = Math.min(left, right);
          const max = Math.max(left, right);
          const value = randomInt(min, max);
          expect(Number.isSafeInteger(value)).toBe(true);
          expect(value).toBeGreaterThanOrEqual(min);
          expect(value).toBeLessThanOrEqual(max);
        },
      ),
      {
        examples: [
          [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, 1 - 2 ** -53],
        ],
      },
    );
  });

  it("stays inside fractional bounds", async () => {
    await assert(
      property(
        double({ min: -1e6, max: 1e6, noNaN: true }),
        double({ min: 1, max: 1e6, noNaN: true }),
        source,
        (min, width, random) => {
          vi.spyOn(Math, "random").mockReturnValue(random);
          const value = randomInt(min, min + width);
          expect(Number.isInteger(value)).toBe(true);
          expect(value).toBeGreaterThanOrEqual(min);
          expect(value).toBeLessThanOrEqual(min + width);
        },
      ),
    );
  });
});
