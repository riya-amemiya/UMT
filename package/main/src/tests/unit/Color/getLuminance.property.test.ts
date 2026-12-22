import { assert, double, integer, property } from "fast-check";

import { getLuminance } from "@/Color/getLuminance";

const channel = integer({ min: 0, max: 255 });

describe("getLuminance properties", () => {
  it("is the sum of the luminances of the separate channels", async () => {
    await assert(
      property(channel, channel, channel, (r, g, b) => {
        expect(getLuminance({ r, g, b })).toBeCloseTo(
          getLuminance({ r, g: 0, b: 0 }) +
            getLuminance({ r: 0, g, b: 0 }) +
            getLuminance({ r: 0, g: 0, b }),
          12,
        );
      }),
    );
  });

  it("restores a gray level through the sRGB encoding formula", async () => {
    await assert(
      property(channel, (gray) => {
        const luminance = getLuminance({ r: gray, g: gray, b: gray });
        expect(
          255 *
            (luminance <= 0.0032
              ? luminance * 12.92
              : 1.055 * luminance ** (1 / 2.4) - 0.055),
        ).toBeCloseTo(gray, 9);
      }),
    );
  });

  it("weights green above red above blue", async () => {
    await assert(
      property(integer({ min: 1, max: 255 }), (level) => {
        const red = getLuminance({ r: level, g: 0, b: 0 });
        expect(getLuminance({ r: 0, g: level, b: 0 }) / red).toBeCloseTo(
          0.7152 / 0.2126,
          9,
        );
        expect(getLuminance({ r: 0, g: 0, b: level }) / red).toBeCloseTo(
          0.0722 / 0.2126,
          9,
        );
      }),
    );
  });

  it("stays between black and white and grows with every channel", async () => {
    await assert(
      property(
        channel,
        channel,
        channel,
        integer({ min: 0, max: 254 }),
        (r, g, b, lower) => {
          const luminance = getLuminance({ r, g, b });
          expect(luminance).toBeGreaterThanOrEqual(0);
          expect(luminance).toBeLessThanOrEqual(1 + Number.EPSILON);
          const higher = lower + 1;
          expect(getLuminance({ r: higher, g, b })).toBeGreaterThan(
            getLuminance({ r: lower, g, b }),
          );
          expect(getLuminance({ r, g: higher, b })).toBeGreaterThan(
            getLuminance({ r, g: lower, b }),
          );
          expect(getLuminance({ r, g, b: higher })).toBeGreaterThan(
            getLuminance({ r, g, b: lower }),
          );
        },
      ),
    );
  });

  it("ignores alpha", async () => {
    await assert(
      property(channel, channel, channel, double(), (r, g, b, a) => {
        expect(getLuminance({ r, g, b, a })).toBe(getLuminance({ r, g, b }));
      }),
    );
  });
});
