import {
  assert,
  constantFrom,
  double,
  integer,
  nat,
  property,
} from "fast-check";

import { unitConverterInitialization } from "@/Unit/unitConverterInitialization";

const unitsPerMeter = {
  meters: 1,
  kilometers: 0.001,
  centimeters: 100,
  millimeters: 1000,
  inches: 39.3701,
};
const convertLength = unitConverterInitialization(unitsPerMeter);

const unit = constantFrom(
  "meters" as const,
  "kilometers" as const,
  "centimeters" as const,
  "millimeters" as const,
  "inches" as const,
);
const length = double({ min: 0.01, max: 1_000_000, noNaN: true });

describe("unitConverterInitialization properties", () => {
  it("scales by the ratio of the units within rounding error", async () => {
    await assert(
      property(length, unit, unit, (value, from, to) => {
        const expected = (value / unitsPerMeter[from]) * unitsPerMeter[to];
        expect(
          Math.abs(convertLength(value, from, to) - expected),
        ).toBeLessThanOrEqual(16 * Number.EPSILON * expected);
      }),
    );
  });

  it("returns to the original value through any other unit", async () => {
    await assert(
      property(
        integer({ min: -1_000_000, max: 1_000_000 }),
        unit,
        unit,
        (value, from, to) => {
          expect(
            Math.abs(
              convertLength(convertLength(value, from, to), to, from) - value,
            ),
          ).toBeLessThanOrEqual(32 * Number.EPSILON * Math.abs(value));
        },
      ),
    );
  });

  it("converts zero to zero and one base unit to the ratio of the target", async () => {
    await assert(
      property(unit, unit, (from, to) => {
        expect(convertLength(0, from, to)).toBe(0);
        expect(convertLength(1, "meters", to)).toBe(unitsPerMeter[to]);
      }),
    );
  });

  // Returns 1.5e-10 for 150 nanometers in meters, because the intermediate
  // result 1.5e-7 prints in exponent notation; 1.5e-7 is expected.
  it.fails("converts through intermediate values below 1e-6", async () => {
    const convert = unitConverterInitialization({
      meters: 1,
      nanometers: 1_000_000_000,
    });
    await assert(
      property(nat(1_000_000), (value) => {
        expect(
          Math.abs(convert(value, "nanometers", "meters") - value / 1e9),
        ).toBeLessThanOrEqual((16 * Number.EPSILON * value) / 1e9);
      }),
      { examples: [[150]] },
    );
  });
});
