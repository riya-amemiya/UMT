import {
  assert,
  constantFrom,
  integer,
  nat,
  property,
  stringMatching,
} from "fast-check";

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
const coefficient = integer({ min: -99, max: 99 }).filter(
  (value) => value !== 0,
);
const signed = (value: number) => (value < 0 ? String(value) : `+${value}`);

describe("literalExpression properties", () => {
  it("solves ax + b = c as a reduced fraction with the terms in any order", async () => {
    await assert(
      property(coefficient, constantTerm, constantTerm, (a, b, c) => {
        const expected = fraction(c - b, a);
        expect(literalExpression(`${a}x${signed(b)}=${c}`)).toBe(expected);
        expect(literalExpression(`${c}=${a}x${signed(b)}`)).toBe(expected);
        expect(literalExpression(`${b}${signed(a)}x=${c}`)).toBe(expected);
        expect(literalExpression(`${c}=${b}${signed(a)}x`)).toBe(expected);
      }),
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

  it("reduces fractions whose denominator starts with the digit 1", async () => {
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

  it("solves equations with a negative coefficient", async () => {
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

  it("moves a decimal constant to the other side", async () => {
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

  it("moves every constant to the other side", async () => {
    await assert(
      property(constantTerm, constantTerm, constantTerm, (b, d, c) => {
        expect(literalExpression(`x${signed(b)}${signed(d)}=${c}`)).toBe(
          String(c - b - d),
        );
      }),
      { examples: [[1, 2, 8]] },
    );
  });

  it("solves equations with the variable on both sides", async () => {
    await assert(
      property(
        coefficient,
        coefficient,
        constantTerm,
        constantTerm,
        (a, d, b, c) => {
          expect(literalExpression(`${a}x${signed(b)}=${c}${signed(d)}x`)).toBe(
            a === d ? "" : fraction(c - b, a - d),
          );
        },
      ),
      { examples: [[2, 2, 1, 5]] },
    );
  });

  it("solves equations with a decimal coefficient", async () => {
    await assert(
      property(coefficient, constantTerm, (tenths, c) => {
        expect(literalExpression(`${tenths / 10}x=${c}`)).toBe(
          fraction(c * 10, tenths),
        );
      }),
    );
  });

  it("evaluates parentheses, products and quotients in the constants", async () => {
    await assert(
      property(
        coefficient,
        integer({ min: 1, max: 99 }),
        integer({ min: 1, max: 99 }),
        constantTerm,
        (a, y, z, c) => {
          expect(
            literalExpression(`${y}*(${y}-${z})${signed(a)}x=(${c * z})/${z}`),
          ).toBe(fraction(c - y * (y - z), a));
        },
      ),
    );
  });

  it("returns an equation that is not linear in one variable unchanged", async () => {
    await assert(
      property(
        integer({ min: 2, max: 9 }),
        constantTerm,
        constantFrom(
          (a: number, c: number) => `${a}x+y=${c}`,
          (a: number, c: number) => `x^${a}=${c}`,
          (a: number, c: number) => `(x+1)*${a}=${c}`,
          (a: number, c: number) => `(1+x+1)*${a}=${c}`,
          (a: number, c: number) => `${a}x=${c}+`,
          (a: number, c: number) => `${a}x=$${c}`,
        ),
        (a, c, write) => {
          expect(literalExpression(write(a, c))).toBe(write(a, c));
        },
      ),
    );
  });
});
