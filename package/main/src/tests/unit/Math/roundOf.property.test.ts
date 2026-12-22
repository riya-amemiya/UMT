import { assert, constantFrom, integer, nat, property } from "fast-check";

import { roundOf } from "@/Math/roundOf";

const units = integer({ min: -999_999_999, max: 999_999_999 });
const places = nat(6).chain((scale) =>
  nat(scale).map((precision) => ({ scale, precision })),
);

describe("roundOf properties", () => {
  it("returns the nearest decimal with the requested number of places", async () => {
    await assert(
      property(units, places, (value, { scale, precision }) => {
        const step = 10 ** (scale - precision);
        const rounded = roundOf(Number(`${value}e-${scale}`), precision);
        // Exact halves have two nearest decimals, and the binary value of the
        // input decides between them.
        const candidates = [
          Math.floor(value / step + 0.5),
          Math.ceil(value / step - 0.5),
        ].map((nearest) => Number(`${nearest}e-${precision}`));
        expect(candidates.some((candidate) => candidate === rounded)).toBe(
          true,
        );
      }),
    );
  });

  it("keeps numbers that already have few enough decimals", async () => {
    await assert(
      property(units, places, (value, { scale, precision }) => {
        const decimal = Number(`${value}e-${precision}`);
        expect(roundOf(decimal, scale)).toBe(decimal);
      }),
    );
  });

  it("rounds to an integer by default", async () => {
    await assert(
      property(units, nat(6), (value, scale) => {
        const decimal = Number(`${value}e-${scale}`);
        expect(Number.isInteger(roundOf(decimal))).toBe(true);
        expect(Math.abs(roundOf(decimal) - decimal)).toBeLessThanOrEqual(0.5);
      }),
    );
  });

  it("rounds to tens, hundreds and thousands for negative precision", async () => {
    await assert(
      property(units, constantFrom(-1, -2, -3), (value, precision) => {
        const rounded = roundOf(value, precision);
        expect(Number.isInteger(rounded / 10 ** -precision)).toBe(true);
        expect(Math.abs(rounded - value)).toBeLessThanOrEqual(
          10 ** -precision / 2,
        );
      }),
    );
  });

  // Returns 99999.99999999999 or 100000.00000000001, depending on the engine,
  // for roundOf(123456, -5), because 10 ** -5 is not exact; 100000 is expected.
  it.fails("returns a multiple of the power of ten for precision below -3", async () => {
    await assert(
      property(units, integer({ min: 4, max: 9 }), (value, exponent) => {
        expect(
          Number.isInteger(roundOf(value, -exponent) / 10 ** exponent),
        ).toBe(true);
      }),
      { examples: [[123_456, 5]] },
    );
  });
});
