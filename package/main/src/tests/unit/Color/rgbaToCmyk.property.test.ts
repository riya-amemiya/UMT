import { assert, double, integer, property } from "fast-check";

import { rgbaToCmyk } from "@/Color/rgbaToCmyk";

const channel = integer({ min: 0, max: 255 });
// The function rounds each percentage to two decimals.
const ROUNDING = 0.005 + 1e-9;

describe("rgbaToCmyk properties", () => {
  it("puts the brightest channel into black and the rest into ink", async () => {
    await assert(
      property(channel, channel, channel, (r, g, b) => {
        const { c, m, y, k } = rgbaToCmyk({ r, g, b });
        const brightest = Math.max(r, g, b);
        expect(Math.abs(k - (100 * (255 - brightest)) / 255)).toBeLessThan(
          ROUNDING,
        );
        for (const [value, ink] of [
          [r, c],
          [g, m],
          [b, y],
        ]) {
          expect(
            Math.abs(
              ink -
                (brightest === 0 ? 0 : (100 * (brightest - value)) / brightest),
            ),
          ).toBeLessThan(ROUNDING);
        }
      }),
    );
  });

  it("stays within 0-100 and never uses all three inks", async () => {
    await assert(
      property(channel, channel, channel, (r, g, b) => {
        const { c, m, y, k } = rgbaToCmyk({ r, g, b });
        expect(Math.min(c, m, y)).toBeCloseTo(0, 10);
        expect(Math.min(c, m, y, k)).toBeGreaterThanOrEqual(0);
        expect(Math.max(c, m, y, k)).toBeLessThanOrEqual(100);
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
          expect(rgbaToCmyk({ r, g, b, a })).toEqual({
            ...rgbaToCmyk({ r, g, b }),
            a,
          });
          expect(rgbaToCmyk({ r, g, b }).a).toBe(1);
        },
      ),
    );
  });
});
