import { assert, integer, property, record } from "fast-check";

import { getContrastRatio } from "@/Color/getContrastRatio";

const channel = integer({ min: 0, max: 255 });
const color = record({ r: channel, g: channel, b: channel });
const BLACK = { r: 0, g: 0, b: 0 };
const WHITE = { r: 255, g: 255, b: 255 };

describe("getContrastRatio properties", () => {
  it("does not depend on the argument order", async () => {
    await assert(
      property(color, color, (left, right) => {
        expect(getContrastRatio(left, right)).toBe(
          getContrastRatio(right, left),
        );
      }),
    );
  });

  it("ranges from 1 for equal colors to 21", async () => {
    await assert(
      property(color, color, (left, right) => {
        const ratio = getContrastRatio(left, right);
        expect(getContrastRatio(left, { ...left })).toBe(1);
        expect(ratio).toBeGreaterThanOrEqual(1);
        expect(ratio).toBeLessThanOrEqual(21 * (1 + 4 * Number.EPSILON));
      }),
    );
  });

  it("splits the contrast of black and white at every color", async () => {
    await assert(
      property(color, (middle) => {
        expect(
          getContrastRatio(BLACK, middle) * getContrastRatio(middle, WHITE),
        ).toBeCloseTo(21, 10);
      }),
    );
  });

  it("multiplies along any three colors ordered by luminance", async () => {
    await assert(
      property(color, color, color, (first, second, third) => {
        const [small, medium, large] = [
          getContrastRatio(first, second),
          getContrastRatio(second, third),
          getContrastRatio(first, third),
        ].sort((left, right) => left - right);
        expect(small * medium).toBeCloseTo(large, 10);
      }),
    );
  });
});
