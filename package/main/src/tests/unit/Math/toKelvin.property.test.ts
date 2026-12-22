import { assert, integer, nat, property } from "fast-check";

import { toCelsius } from "@/Math/toCelsius";
import { toKelvin } from "@/Math/toKelvin";

const units = integer({ min: -99_999_999, max: 99_999_999 });

describe("toKelvin properties", () => {
  it("shifts by exactly 273.15 without floating point errors", async () => {
    await assert(
      property(units, nat(6), (value, scale) => {
        expect(toKelvin(Number(`${value}e-${scale}`))).toBe(
          Number(
            `${BigInt(value) * 10n ** BigInt(6 - scale) + 273_150_000n}e-6`,
          ),
        );
      }),
    );
  });

  it("is undone by toCelsius", async () => {
    await assert(
      property(units, nat(6), (value, scale) => {
        const celsius = Number(`${value}e-${scale}`);
        expect(toCelsius(toKelvin(celsius))).toBe(celsius);
      }),
    );
  });

  // Returns 273.15 for toKelvin(1.5e-7), because numbers that print in exponent
  // notation are rounded away; 273.15000015 is expected.
  it.fails("shifts temperatures below 1e-6", async () => {
    await assert(
      property(
        integer({ min: 1, max: 99 }),
        integer({ min: 7, max: 9 }),
        (value, scale) => {
          expect(toKelvin(Number(`${value}e-${scale}`))).toBe(
            Number(
              `${BigInt(value) * 10n ** BigInt(9 - scale) + 273_150_000_000n}e-9`,
            ),
          );
        },
      ),
      { examples: [[15, 8]] },
    );
  });
});
