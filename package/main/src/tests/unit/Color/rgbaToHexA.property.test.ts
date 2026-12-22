import { assert, double, integer, property } from "fast-check";

import { hexaToRgba } from "@/Color/hexaToRgba";
import { rgbaToHexA } from "@/Color/rgbaToHexA";

const channel = integer({ min: 0, max: 255 });

describe("rgbaToHexA properties", () => {
  it("writes integer channels and alpha as one 32-bit hexadecimal number", async () => {
    await assert(
      property(channel, channel, channel, channel, (r, g, b, alpha) => {
        const code = rgbaToHexA({ r, g, b, a: alpha / 255 });
        expect(code).toMatch(/^#[\da-f]{8}$/);
        expect(Number.parseInt(code.slice(1), 16)).toBe(
          r * 2 ** 24 + g * 2 ** 16 + b * 2 ** 8 + alpha,
        );
      }),
    );
  });

  it("is inverted by hexaToRgba for integer channels and two-decimal alpha", async () => {
    await assert(
      property(
        channel,
        channel,
        channel,
        integer({ min: 0, max: 100 }),
        (r, g, b, percent) => {
          const color = { r, g, b, a: percent / 100 };
          expect(hexaToRgba(rgbaToHexA(color))).toEqual(color);
        },
      ),
    );
  });

  it("rounds alpha to the nearest of 256 levels", async () => {
    await assert(
      property(double({ min: 0, max: 1, noNaN: true }), (a) => {
        const level = Number.parseInt(
          rgbaToHexA({ r: 0, g: 0, b: 0, a }).slice(7),
          16,
        );
        expect(Math.abs(level - a * 255)).toBeLessThanOrEqual(0.5);
      }),
    );
  });

  // Returns "#7f.80000ff" for r = 127.5, a value that hslaToRgba produces;
  // the documented result is a hexadecimal color code.
  it.fails("returns an eight-digit code for fractional channels", async () => {
    await assert(
      property(
        double({ min: 0, max: 255, noNaN: true, noInteger: true }),
        (r) => {
          expect(rgbaToHexA({ r, g: 0, b: 0 })).toMatch(/^#[\da-f]{8}$/);
        },
      ),
      { examples: [[127.5]] },
    );
  });
});
