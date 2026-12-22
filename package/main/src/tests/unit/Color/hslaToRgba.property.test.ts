import { assert, boolean, double, integer, property } from "fast-check";

import { hslaToRgba } from "@/Color/hslaToRgba";
import { rgbaToHsla } from "@/Color/rgbaToHsla";

const channel = integer({ min: 0, max: 255 });
const wholeDegree = integer({ min: 0, max: 360 });
const percentage = integer({ min: 0, max: 10_000 }).map((n) => n / 100);
// The arithmetic drops up to two terms below 1e-6 (see addition and
// multiplication), and the function rounds each channel to two decimals.
const LOST_TERMS = 255 * 2e-6;
const ROUNDING = 0.005 + LOST_TERMS;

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
  it("matches the CSS formula for hues in whole degrees", async () => {
    await assert(
      property(wholeDegree, percentage, percentage, (h, s, l) => {
        const { r, g, b, a } = hslaToRgba(h, s, l);
        const expected = cssHslToRgb(h, s, l);
        expect(a).toBe(1);
        for (const [index, value] of [r, g, b].entries()) {
          expect(Math.abs(value - expected[index])).toBeLessThanOrEqual(
            ROUNDING,
          );
        }
      }),
    );
  });

  // hslaToRgba(120.5, 100, 50) returns { r: 0, g: 255, b: 21.25, a: 1 }, the
  // color of hue 125; hue 120.5 is { r: 0, g: 255, b: 2.13, a: 1 }.
  it.fails("matches the CSS formula for hues with decimals", async () => {
    await assert(
      property(
        integer({ min: 0, max: 36_000 }).map((n) => n / 100),
        percentage,
        percentage,
        (h, s, l) => {
          const { r, g, b } = hslaToRgba(h, s, l);
          const expected = cssHslToRgb(h, s, l);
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

  it("restores a color with two channel levels converted by rgbaToHsla", async () => {
    // Two levels give a hue that is a multiple of 60, so only the rounding of
    // saturation, lightness and the result remains.
    const tolerance = 0.005 * (5.1 + 1.275 + 1) + LOST_TERMS;
    await assert(
      property(
        channel,
        channel,
        boolean(),
        boolean(),
        boolean(),
        (first, second, red, green, blue) => {
          const color = [red, green, blue].map((flag) =>
            flag ? first : second,
          );
          const [r, g, b] = color;
          const hsla = rgbaToHsla({ r, g, b });
          const restored = hslaToRgba(hsla.h, hsla.s, hsla.l, hsla.a);
          for (const [index, value] of [
            restored.r,
            restored.g,
            restored.b,
          ].entries()) {
            expect(Math.abs(value - color[index])).toBeLessThanOrEqual(
              tolerance,
            );
          }
        },
      ),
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
