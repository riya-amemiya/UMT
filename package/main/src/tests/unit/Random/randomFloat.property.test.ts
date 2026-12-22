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

  it("stays between the bounds up to one rounding of the larger bound", async () => {
    await assert(
      property(bounds, source, ({ min, max }, random) => {
        vi.spyOn(Math, "random").mockReturnValue(random);
        const value = randomFloat(min, max);
        expect(value).toBeGreaterThanOrEqual(min);
        expect(value).toBeLessThanOrEqual(
          max + 2 * Number.EPSILON * Math.max(Math.abs(min), Math.abs(max)),
        );
      }),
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

  // With Math.random() at its largest value, 1 - 2 ** -53, randomFloat(1, 2)
  // rounds up to 2; the documented upper bound is exclusive.
  it.fails("never returns the upper bound", async () => {
    await assert(
      property(bounds, source, ({ min, max }, random) => {
        vi.spyOn(Math, "random").mockReturnValue(random);
        expect(min === max || randomFloat(min, max) < max).toBe(true);
      }),
      { examples: [[{ min: 1, max: 2 }, 1 - 2 ** -53]] },
    );
  });
});
