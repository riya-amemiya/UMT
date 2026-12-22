import { assert, double, property, tuple } from "fast-check";

import { randomFloat } from "@/Random/randomFloat";

const source = double({ min: 0, max: 1, maxExcluded: true, noNaN: true });
const bound = double({ min: -1e100, max: 1e100, noNaN: true });
const bounds = tuple(bound, bound).map(([left, right]) => ({
  min: Math.min(left, right),
  max: Math.max(left, right),
}));

describe("randomFloat properties", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("stays in the half-open interval", async () => {
    const largestSource = 1 - 2 ** -53;
    await assert(
      property(bounds, source, ({ min, max }, random) => {
        vi.spyOn(Math, "random").mockReturnValue(random);
        const value = randomFloat(min, max);
        expect(value).toBeGreaterThanOrEqual(min);
        expect(min === max ? value === min : value < max).toBe(true);
      }),
      {
        examples: [
          [{ min: 1, max: 2 }, largestSource],
          [{ min: -2, max: -1 }, largestSource],
          [{ min: -1e16, max: 1.9 }, largestSource],
          [{ min: 0, max: Number.MIN_VALUE }, largestSource],
          [{ min: 7, max: 7 }, largestSource],
        ],
      },
    );
  });

  it("returns the lower bound when the source is zero", async () => {
    await assert(
      property(bounds, ({ min, max }) => {
        vi.spyOn(Math, "random").mockReturnValue(0);
        expect(randomFloat(min, max) === min).toBe(true);
      }),
    );
  });

  it("never decreases when the source grows", async () => {
    await assert(
      property(bounds, source, source, ({ min, max }, first, second) => {
        const spy = vi.spyOn(Math, "random");
        spy.mockReturnValue(Math.min(first, second));
        const lower = randomFloat(min, max);
        spy.mockReturnValue(Math.max(first, second));
        expect(randomFloat(min, max)).toBeGreaterThanOrEqual(lower);
      }),
    );
  });
});
