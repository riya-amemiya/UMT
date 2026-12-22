import { assert, double, integer, property } from "fast-check";

import { hslaToRgba } from "@/Color/hslaToRgba";
import { rgbaToHsla } from "@/Color/rgbaToHsla";

const channel = integer({ min: 0, max: 255 });
const wholeDegree = integer({ min: 0, max: 360 });
const percentage = integer({ min: 0, max: 10_000 }).map((n) => n / 100);
// Each channel is rounded to two decimals.
const ROUNDING = 0.005 + 1e-9;

// HSL to RGB as given in CSS Color Module Level 4, on a 0-255 scale.
const cssHslToRgb = (h: number, s: number, l: number) =>
  [0, 8, 4].map((offset) => {
    const k = (offset + h / 30) % 12;
    const amplitude = (s / 100) * Math.min(l / 100, 1 - l / 100);
    return (
      255 * (l / 100 - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
    );
  });

describe("hslaToRgba properties", () => {
  it("matches the CSS formula", async () => {
    await assert(
      property(
        integer({ min: 0, max: 36_000 }).map((n) => n / 100),
        percentage,
        percentage,
        (h, s, l) => {
          const { r, g, b, a } = hslaToRgba(h, s, l);
          const expected = cssHslToRgb(h, s, l);
          expect(a).toBe(1);
          for (const [index, value] of [r, g, b].entries()) {
            expect(Math.abs(value - expected[index])).toBeLessThanOrEqual(
              ROUNDING,
            );
          }
        },
      ),
      { examples: [[120.5, 100, 50]] },
    );
  });

  it("treats hues that are whole turns apart as the same color", async () => {
    await assert(
      property(
        wholeDegree,
        integer({ min: -3, max: 3 }),
        percentage,
        percentage,
        (h, turns, s, l) => {
          expect(hslaToRgba(h + turns * 360, s, l)).toEqual(
            hslaToRgba(h, s, l),
          );
        },
      ),
      { examples: [[120, -1, 100, 50]] },
    );
  });

  it("restores a color converted by rgbaToHsla", async () => {
    // Every rounded value is off by at most 0.005. A channel moves by at most
    // 5.1 per point of lightness, 1.275 per point of saturation and 4.25 per
    // degree.
    const tolerance = 0.005 * (5.1 + 1.275 + 4.25 + 1) + 1e-9;
    await assert(
      property(channel, channel, channel, (red, green, blue) => {
        const { h, s, l, a } = rgbaToHsla({ r: red, g: green, b: blue });
        const { r, g, b } = hslaToRgba(h, s, l, a);
        expect(Math.abs(r - red)).toBeLessThanOrEqual(tolerance);
        expect(Math.abs(g - green)).toBeLessThanOrEqual(tolerance);
        expect(Math.abs(b - blue)).toBeLessThanOrEqual(tolerance);
      }),
    );
  });

  it("clamps saturation and lightness to 0-100 and alpha to 0-1", async () => {
    await assert(
      property(
        wholeDegree,
        integer({ min: -30_000, max: 30_000 }).map((n) => n / 100),
        integer({ min: -30_000, max: 30_000 }).map((n) => n / 100),
        double({ min: -2, max: 2, noNaN: true }),
        (h, s, l, a) => {
          const limit = (value: number, max: number) =>
            Math.min(max, Math.max(0, value));
          expect(hslaToRgba(h, s, l, a)).toEqual(
            hslaToRgba(h, limit(s, 100), limit(l, 100), limit(a, 1)),
          );
        },
      ),
    );
  });
});
