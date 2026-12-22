import {
  assert,
  integer,
  nat,
  property,
  string as stringArbitrary,
} from "fast-check";

import { convertCurrency } from "@/Math/calculator/convertCurrency";

const symbol = stringArbitrary({ unit: "grapheme", minLength: 1 });

describe("convertCurrency properties", () => {
  it("returns the exact decimal product of amount and rate for any symbol", async () => {
    await assert(
      property(
        symbol,
        integer({ min: -99_999, max: 99_999 }),
        nat(2),
        integer({ min: 1, max: 9999 }),
        nat(3),
        (currency, amount, amountScale, rate, rateScale) => {
          expect(
            convertCurrency(
              `${currency}${Number(`${amount}e-${amountScale}`)}`,
              { [currency]: Number(`${rate}e-${rateScale}`) },
            ),
          ).toBe(
            String(Number(`${amount * rate}e-${amountScale + rateScale}`)),
          );
        },
      ),
    );
  });

  it("returns text that does not start with a configured symbol unchanged", async () => {
    await assert(
      property(
        stringArbitrary({ unit: "grapheme" }),
        symbol,
        nat(),
        (text, currency, rate) => {
          expect(convertCurrency(text)).toBe(text);
          expect(convertCurrency(`#${text}`, { [`$${currency}`]: rate })).toBe(
            `#${text}`,
          );
        },
      ),
    );
  });

  it("returns the input unchanged when the amount or the rate is not a number", async () => {
    await assert(
      property(
        symbol,
        nat(),
        stringArbitrary({ unit: "grapheme" }),
        (currency, value, text) => {
          expect(
            convertCurrency(`${currency}#${text}`, { [currency]: value }),
          ).toBe(`${currency}#${text}`);
          expect(
            convertCurrency(`${currency}${value}`, { [currency]: `#${text}` }),
          ).toBe(`${currency}${value}`);
        },
      ),
    );
  });

  // Returns "R$5" for the rates { R: 8, R$: 30 }, because the shorter symbol
  // matches first and the search stops there; "150" is expected.
  it.fails("finds a symbol that starts with another configured symbol", async () => {
    await assert(
      property(nat(999), nat(99), nat(99), (amount, randRate, realRate) => {
        expect(
          convertCurrency(`R$${amount}`, { R: randRate, R$: realRate }),
        ).toBe(String(amount * realRate));
      }),
      { examples: [[5, 8, 30]] },
    );
  });
});
