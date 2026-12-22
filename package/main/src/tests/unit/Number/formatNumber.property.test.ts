import {
  assert,
  constantFrom,
  integer,
  maxSafeInteger,
  nat,
  property,
} from "fast-check";

import { formatNumber } from "@/Number/formatNumber";

describe("formatNumber properties", () => {
  it("groups the digits of an integer by three", async () => {
    await assert(
      property(maxSafeInteger(), (value) => {
        const formatted = formatNumber(value, { locale: "en-US" });
        expect(formatted).toMatch(/^-?\d{1,3}(?:,\d{3})*$/);
        expect(Number(formatted.replaceAll(",", ""))).toBe(value);
      }),
    );
  });

  it("swaps the separators between the en-US and de-DE locales", async () => {
    await assert(
      property(integer(), nat(3), (units, scale) => {
        const value = Number(`${units}e-${scale}`);
        const swapped = [...formatNumber(value, { locale: "de-DE" })].map(
          (character) => {
            if (character === ".") {
              return ",";
            }
            return character === "," ? "." : character;
          },
        );
        expect(swapped.join("")).toBe(formatNumber(value, { locale: "en-US" }));
      }),
    );
  });

  it("pads to the minimum and cuts to the maximum number of fraction digits", async () => {
    await assert(
      property(integer(), nat(6), nat(6), nat(6), (units, scale, x, y) => {
        const minimumFractionDigits = Math.min(x, y);
        const maximumFractionDigits = Math.max(x, y);
        const value = Number(`${units}e-${scale}`);
        const formatted = formatNumber(value, {
          locale: "en-US",
          minimumFractionDigits,
          maximumFractionDigits,
        });
        const fraction = formatted.split(".")[1] ?? "";
        expect(fraction.length).toBeGreaterThanOrEqual(minimumFractionDigits);
        expect(fraction.length).toBeLessThanOrEqual(maximumFractionDigits);
        expect(
          Math.abs(Number(formatted.replaceAll(",", "")) - value),
        ).toBeLessThanOrEqual(
          0.5 * 10 ** -maximumFractionDigits +
            2 * Number.EPSILON * Math.abs(value),
        );
      }),
    );
  });

  it("formats a fraction as a percentage", async () => {
    await assert(
      property(integer({ min: -999, max: 999 }), (percent) => {
        expect(
          formatNumber(percent / 100, { locale: "en-US", style: "percent" }),
        ).toBe(`${percent}%`);
      }),
    );
  });

  it("puts the currency symbol before the amount with the minor units of the currency", async () => {
    await assert(
      property(
        nat(99_999),
        constantFrom(
          { currency: "USD", symbol: "$", digits: 2 },
          { currency: "EUR", symbol: "€", digits: 2 },
          { currency: "JPY", symbol: "¥", digits: 0 },
        ),
        (units, { currency, symbol, digits }) => {
          const value = Number(`${units}e-${digits}`);
          const formatted = formatNumber(value, {
            locale: "en-US",
            style: "currency",
            currency,
          });
          expect(formatted.startsWith(symbol)).toBe(true);
          expect(formatted.slice(1).replace(",", "")).toBe(
            value.toFixed(digits),
          );
        },
      ),
    );
  });
});
