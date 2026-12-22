import {
  assert,
  constantFrom,
  integer,
  mixedCase,
  nat,
  property,
  string as stringArbitrary,
} from "fast-check";

import { hexaToRgba } from "@/Color/hexaToRgba";

const channel = integer({ min: 0, max: 255 });
const digits = (length: number) =>
  mixedCase(
    stringArbitrary({
      unit: constantFrom(..."0123456789abcdef"),
      minLength: length,
      maxLength: length,
    }),
  );

describe("hexaToRgba properties", () => {
  it("reads each pair of digits as one channel in either case", async () => {
    await assert(
      property(digits(6), (code) => {
        const { r, g, b, a } = hexaToRgba(`#${code}`);
        expect(r * 0x1_00_00 + g * 0x1_00 + b).toBe(Number(`0x${code}`));
        expect(Math.max(r, g, b)).toBeLessThanOrEqual(255);
        expect(a).toBe(1);
      }),
    );
  });

  it("expands the three-digit form by doubling each digit", async () => {
    await assert(
      property(digits(3), (code) => {
        expect(hexaToRgba(`#${code}`)).toEqual(
          hexaToRgba(`#${code.replaceAll(/./g, "$&$&")}`),
        );
      }),
    );
  });

  it("reads the last pair as alpha rounded to two decimals", async () => {
    await assert(
      property(digits(6), channel, (code, alpha) => {
        const color = hexaToRgba(
          `#${code}${alpha.toString(16).padStart(2, "0")}`,
        );
        expect(color).toEqual({ ...hexaToRgba(`#${code}`), a: color.a });
        expect(Math.abs(color.a - alpha / 255)).toBeLessThanOrEqual(
          0.005 + 1e-12,
        );
        expect(Number(color.a.toFixed(2))).toBe(color.a);
      }),
    );
  });

  it("returns NaN for the channels whose digits are malformed", async () => {
    await assert(
      property(
        digits(8),
        nat(3),
        stringArbitrary({
          unit: constantFrom(..."ghijklmnopqrstuvwyzGHIJKLMNOPQRSTUVWYZ_"),
          minLength: 2,
          maxLength: 2,
        }),
        (code, index, malformed) => {
          const name = (["r", "g", "b", "a"] as const)[index];
          expect(
            hexaToRgba(
              `#${code.slice(0, index * 2)}${malformed}${code.slice(index * 2 + 2)}`,
            ),
          ).toEqual({ ...hexaToRgba(`#${code}`), [name]: Number.NaN });
        },
      ),
      { examples: [["00000000", 0, "zz"]] },
    );
  });
});
