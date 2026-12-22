import { assert, double, integer, property } from "fast-check";

import { rgbaToHsla } from "@/Color/rgbaToHsla";

const channel = integer({ min: 0, max: 255 });

// HSL to RGB as given in CSS Color Module Level 4, on a 0-255 scale.
const cssHslToRgb = (h: number, s: number, l: number) =>
  [0, 8, 4].map((offset) => {
    const k = (offset + h / 30) % 12;
    const amplitude = (s / 100) * Math.min(l / 100, 1 - l / 100);
    return (
      255 * (l / 100 - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
    );
  });

describe("rgbaToHsla properties", () => {
  it("returns the color that the CSS formula maps back to the input", async () => {
    // Each result is off by at most 0.005. A channel moves by at most 5.1 per
    // point of lightness, 1.275 per point of saturation and 4.25 per degree.
    const tolerance = 0.005 * (5.1 + 1.275 + 4.25) + 1e-9;
    await assert(
      property(channel, channel, channel, (r, g, b) => {
        const { h, s, l } = rgbaToHsla({ r, g, b });
        const restored = cssHslToRgb(h, s, l);
        for (const [index, value] of [r, g, b].entries()) {
          expect(Math.abs(restored[index] - value)).toBeLessThanOrEqual(
            tolerance,
          );
        }
      }),
    );
  });

  it("keeps hue within 0-360 and percentages within 0-100", async () => {
    await assert(
      property(channel, channel, channel, (r, g, b) => {
        const { h, s, l } = rgbaToHsla({ r, g, b });
        expect(Math.min(h, s, l)).toBeGreaterThanOrEqual(0);
        expect(h).toBeLessThan(360);
        expect(Math.max(s, l)).toBeLessThanOrEqual(100);
      }),
    );
  });

  it("shifts the hue by 120 degrees when the channels rotate", async () => {
    await assert(
      property(channel, channel, channel, (r, g, b) => {
        const original = rgbaToHsla({ r, g, b });
        const rotated = rgbaToHsla({ r: b, g: r, b: g });
        expect(rotated.s).toBe(original.s);
        expect(rotated.l).toBe(original.l);
        const shift = r === g && g === b ? 0 : 120;
        expect((rotated.h - original.h + 360) % 360).toBeCloseTo(shift, 1);
      }),
    );
  });

  it("carries alpha over unchanged and defaults it to 1", async () => {
    await assert(
      property(
        channel,
        channel,
        channel,
        double({ min: 0, max: 1, noNaN: true }),
        (r, g, b, a) => {
          expect(rgbaToHsla({ r, g, b, a })).toEqual({
            ...rgbaToHsla({ r, g, b }),
            a,
          });
          expect(rgbaToHsla({ r, g, b }).a).toBe(1);
        },
      ),
    );
  });
});
