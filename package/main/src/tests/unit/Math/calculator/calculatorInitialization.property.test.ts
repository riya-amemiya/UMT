import { assert, constantFrom, integer, nat, property } from "fast-check";

import { calculatorInitialization } from "@/Math/calculator/calculatorInitialization";

const symbol = constantFrom("$", "€", "¥", "EUR", "R$");
const rate = integer({ min: 1, max: 99 });

describe("calculatorInitialization properties", () => {
  it("multiplies an amount by the rate of its currency", async () => {
    await assert(
      property(symbol, rate, nat(999), (currency, exchangeRate, amount) => {
        const convert = calculatorInitialization({ [currency]: exchangeRate });
        expect(convert(`${currency}${amount}`)).toBe(
          String(amount * exchangeRate),
        );
        expect(convert(`${currency}${amount} * 2 `)).toBe(
          String(amount * exchangeRate * 2),
        );
      }),
    );
  });

  it("keeps the rates for every later call and accepts numeric strings", async () => {
    await assert(
      property(rate, rate, nat(999), (first, second, amount) => {
        const convertFirst = calculatorInitialization({ $: first });
        const convertSecond = calculatorInitialization({ $: String(second) });
        for (let call = 0; call < 2; call++) {
          expect(convertFirst(`$${amount}`)).toBe(String(amount * first));
          expect(convertSecond(`$${amount}`)).toBe(String(amount * second));
        }
      }),
    );
  });

  it("evaluates expressions without a currency", async () => {
    await assert(
      property(nat(9999), nat(9999), rate, (x, y, exchangeRate) => {
        expect(calculatorInitialization({ $: exchangeRate })(`${x}-${y}`)).toBe(
          String(x - y),
        );
      }),
    );
  });

  // Returns "100+$2" for "$1+$2" at a rate of 100, because only the first
  // amount of a currency is converted per pass; "300" is expected.
  it.fails("converts every amount of the same currency", async () => {
    await assert(
      property(rate, nat(999), nat(999), (exchangeRate, x, y) => {
        expect(
          calculatorInitialization({ $: exchangeRate })(`$${x}+$${y}`),
        ).toBe(String((x + y) * exchangeRate));
      }),
      { examples: [[100, 1, 2]] },
    );
  });

  // Returns "100.5" for "$1.5" at a rate of 100, because only the digits before
  // the decimal point are converted; "150" is expected.
  it.fails("converts amounts with decimals", async () => {
    await assert(
      property(rate, nat(9999), (exchangeRate, tenths) => {
        expect(
          calculatorInitialization({ $: exchangeRate })(`$${tenths / 10}`),
        ).toBe(String((tenths * exchangeRate) / 10));
      }),
      { examples: [[100, 15]] },
    );
  });
});
