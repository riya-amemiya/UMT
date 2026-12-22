import {
  array,
  assert,
  constantFrom,
  integer,
  nat,
  property,
  tuple,
} from "fast-check";

import { calculatorCore } from "@/Math/calculator/core";

const signedTerms = array(tuple(constantFrom("+", "-"), nat(9999), nat(3)), {
  minLength: 1,
});
const factor = integer({ min: 1, max: 99 });

describe("calculatorCore properties", () => {
  it("evaluates sums and differences of decimals exactly from left to right", async () => {
    await assert(
      property(nat(9999), signedTerms, (first, terms) => {
        let text = String(first);
        let thousandths = first * 1000;
        for (const [operator, units, scale] of terms) {
          text += `${operator}${Number(`${units}e-${scale}`)}`;
          thousandths +=
            (operator === "+" ? 1 : -1) * units * 10 ** (3 - scale);
        }
        expect(calculatorCore(text)).toBe(String(thousandths / 1000));
      }),
    );
  });

  it("combines an operator with the sign of the next number", async () => {
    await assert(
      property(
        integer({ min: -9999, max: 9999 }),
        integer({ min: -9999, max: 9999 }),
        (x, y) => {
          expect(calculatorCore(`${x}+${y}`)).toBe(String(x + y));
          expect(calculatorCore(`${x}-${y}`)).toBe(String(x - y));
          expect(calculatorCore(`${x}-+${Math.abs(y)}`)).toBe(
            String(x - Math.abs(y)),
          );
        },
      ),
    );
  });

  it("multiplies, divides and raises to a power", async () => {
    await assert(
      property(
        integer({ min: -99, max: 99 }),
        factor,
        factor,
        nat(4),
        (x, y, z, exponent) => {
          expect(calculatorCore(`${x}*${y}`)).toBe(String(x * y));
          expect(calculatorCore(`${x * y * z}/${y}/${z}`)).toBe(String(x));
          expect(calculatorCore(`${y % 20}^${exponent}`)).toBe(
            String((y % 20) ** exponent),
          );
        },
      ),
    );
  });

  it("rounds a quotient to ten decimals", async () => {
    await assert(
      property(integer({ min: -9999, max: 9999 }), factor, (x, y) => {
        const result = Number(calculatorCore(`${x}/${y}`));
        expect(Math.abs(result - x / y)).toBeLessThanOrEqual(0.51e-10);
        expect(Number(result.toFixed(10))).toBe(result);
      }),
    );
  });

  it("returns a division by zero unchanged", async () => {
    await assert(
      property(nat(), (x) => {
        expect(calculatorCore(`${x}/0`)).toBe(`${x}/0`);
      }),
    );
  });

  it("keeps the operator in front of a product or a power", async () => {
    await assert(
      property(
        nat(999),
        nat(20),
        constantFrom("*", "^"),
        nat(3),
        (x, y, operator, z) => {
          expect(calculatorCore(`${x}-${y}${operator}${z}`)).toBe(
            String(x - (operator === "*" ? y * z : y ** z)),
          );
        },
      ),
      { examples: [[10, 2, "*", 0]] },
    );
  });

  it("resolves products and quotients from left to right", async () => {
    await assert(
      property(factor, factor, factor, (x, y, z) => {
        expect(calculatorCore(`${x * y}/${y}*${z}`)).toBe(String(x * z));
      }),
      { examples: [[4, 2, 4]] },
    );
  });

  it("resolves a chain of powers from the right", async () => {
    await assert(
      property(nat(5), nat(3), nat(2), (x, y, z) => {
        expect(calculatorCore(`${x}^${y}^${z}`)).toBe(String(x ** (y ** z)));
      }),
    );
  });

  it("resolves a power before the product that follows it", async () => {
    await assert(
      property(nat(9), nat(3), factor, (base, exponent, z) => {
        expect(calculatorCore(`${base}^${exponent}*${z}`)).toBe(
          String(base ** exponent * z),
        );
      }),
      { examples: [[2, 2, 3]] },
    );
  });

  it("continues with quotients below 1e-6", async () => {
    await assert(
      property(
        integer({ min: 1, max: 9 }),
        integer({ min: 7, max: 9 }),
        nat(9),
        (x, zeros, y) => {
          expect(calculatorCore(`${x}/${10 ** zeros}+${y}`)).toBe(
            String(Number(`${y * 10 ** zeros + x}e-${zeros}`)),
          );
        },
      ),
      { examples: [[1, 7, 1]] },
    );
  });

  it("returns an integer unchanged", async () => {
    await assert(
      property(nat(), (x) => {
        expect(calculatorCore(String(x))).toBe(String(x));
      }),
      { examples: [[964_374_239]] },
    );
  });
});
