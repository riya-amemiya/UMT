import { assert, integer, nat, property, stringMatching } from "fast-check";

import { literalExpression } from "@/Math/calculator/literalExpression";

const fraction = (numerator: number, denominator: number) => {
  let divisor = Math.abs(denominator);
  while (numerator % divisor !== 0 || denominator % divisor !== 0) {
    divisor--;
  }
  const sign = Math.sign(denominator);
  // Adding 0 turns -0 into 0.
  const reduced = String((sign * numerator) / divisor + 0);
  return divisor === Math.abs(denominator)
    ? reduced
    : `${reduced}/${Math.abs(denominator) / divisor}`;
};

const constantTerm = integer({ min: -9999, max: 9999 });
const signed = (value: number) => (value < 0 ? String(value) : `+${value}`);

describe("literalExpression properties", () => {
  it("solves ax + b = c with a one-digit coefficient as a reduced fraction", async () => {
    await assert(
      property(
        integer({ min: 1, max: 9 }),
        constantTerm,
        constantTerm,
        (a, b, c) => {
          const expected = fraction(c - b, a);
          expect(literalExpression(`${a}x${signed(b)}=${c}`)).toBe(expected);
          expect(literalExpression(`${c}=${a}x${signed(b)}`)).toBe(expected);
        },
      ),
    );
  });

  it("returns the constant for a variable with any name and no coefficient", async () => {
    await assert(
      property(
        stringMatching(/^[A-Za-z]{1,8}$/),
        constantTerm,
        constantTerm,
        (name, b, c) => {
          expect(literalExpression(`${name}=${c}`)).toBe(String(c));
          expect(literalExpression(`${name}${signed(b)}=${c}`)).toBe(
            String(c - b),
          );
        },
      ),
    );
  });

  it("returns an empty string when both sides are equal", async () => {
    await assert(
      property(nat(), constantTerm, (a, b) => {
        const side = `${a}x${signed(b)}`;
        expect(literalExpression(`${side}=${side}`)).toBe("");
      }),
    );
  });

  // Returns "70" for "20x=14", because "7/10" is mistaken for a fraction with
  // the denominator 1; "7/10" is expected.
  it.fails("reduces fractions whose denominator starts with the digit 1", async () => {
    await assert(
      property(
        integer({ min: 10, max: 99 }),
        integer({ min: 1, max: 999 }),
        (a, c) => {
          expect(literalExpression(`${a}x=${c}`)).toBe(fraction(c, a));
        },
      ),
      { examples: [[20, 14]] },
    );
  });

  // Returns "4" for "-2x=4", because the sign of the coefficient is dropped
  // together with the coefficient; "-2" is expected.
  it.fails("solves equations with a negative coefficient", async () => {
    await assert(
      property(
        integer({ min: -9, max: -1 }),
        integer({ min: 1, max: 999 }),
        (a, c) => {
          expect(literalExpression(`${a}x=${c}`)).toBe(fraction(c, a));
        },
      ),
      { examples: [[-2, 4]] },
    );
  });

  // Returns "1" for "x+1.5=2", because the constant is cut at the decimal
  // point; "0.5" is expected.
  it.fails("moves a decimal constant to the other side", async () => {
    await assert(
      property(
        integer({ min: 1, max: 9999 }),
        integer({ min: 1, max: 9999 }),
        (tenths, c) => {
          expect(literalExpression(`x+${tenths / 10}=${c}`)).toBe(
            String((c * 10 - tenths) / 10),
          );
        },
      ),
      { examples: [[15, 2]] },
    );
  });

  // Returns "7" for "x+1+2=8", because only the first constant next to the
  // variable is moved; "5" is expected.
  it.fails("moves every constant to the other side", async () => {
    await assert(
      property(constantTerm, constantTerm, constantTerm, (b, d, c) => {
        expect(literalExpression(`x${signed(b)}${signed(d)}=${c}`)).toBe(
          String(c - b - d),
        );
      }),
      { examples: [[1, 2, 8]] },
    );
  });
});
