import { assert, double, integer, property } from "fast-check";

import { cmykToRgba } from "@/Color/cmykToRgba";
import { rgbaToCmyk } from "@/Color/rgbaToCmyk";

const channel = integer({ min: 0, max: 255 });
const alpha = double({ min: 0, max: 1, noNaN: true });
const percentage = integer({ min: 0, max: 10_000 }).map((n) => n / 100);
const anyPercentage = integer({ min: -30_000, max: 30_000 }).map(
  (n) => n / 100,
);

describe("cmykToRgba properties", () => {
  it("restores every integer color converted by rgbaToCmyk", async () => {
    await assert(
      property(channel, channel, channel, alpha, (r, g, b, a) => {
        const cmyk = rgbaToCmyk({ r, g, b, a });
        expect(cmykToRgba(cmyk.c, cmyk.m, cmyk.y, cmyk.k, cmyk.a)).toEqual({
          r,
          g,
          b,
          a,
        });
      }),
    );
  });

  it("returns the integers nearest to 255 * (1 - ink) * (1 - black)", async () => {
    await assert(
      property(percentage, percentage, percentage, percentage, (c, m, y, k) => {
        const { r, g, b, a } = cmykToRgba(c, m, y, k);
        expect(a).toBe(1);
        for (const [ink, value] of [
          [c, r],
          [m, g],
          [y, b],
        ]) {
          expect(Number.isInteger(value)).toBe(true);
          expect(
            Math.abs(value - (255 * (100 - ink) * (100 - k)) / 10_000),
          ).toBeLessThanOrEqual(0.5 + 1e-9);
        }
      }),
    );
  });

  it("clamps percentages to 0-100 and alpha to 0-1", async () => {
    await assert(
      property(
        anyPercentage,
        anyPercentage,
        anyPercentage,
        anyPercentage,
        double({ min: -2, max: 2, noNaN: true }),
        (c, m, y, k, a) => {
          const limit = (value: number, max: number) =>
            Math.min(max, Math.max(0, value));
          expect(cmykToRgba(c, m, y, k, a)).toEqual(
            cmykToRgba(
              limit(c, 100),
              limit(m, 100),
              limit(y, 100),
              limit(k, 100),
              limit(a, 1),
            ),
          );
        },
      ),
    );
  });
});
