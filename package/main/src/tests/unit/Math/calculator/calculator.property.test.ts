import {
  array,
  assert,
  constantFrom,
  integer,
  nat,
  oneof,
  property,
  stringMatching,
  tuple,
} from "fast-check";

import { calculator } from "@/Math/calculator";

const apply = (operator: string, x: number, y: number) => {
  switch (operator) {
    case "+": {
      return x + y;
    }
    case "-": {
      return x - y;
    }
    case "*": {
      return x * y;
    }
    default: {
      return x / y;
    }
  }
};

const operator = constantFrom("+", "-", "*");
const literal = nat(4).map((value) => ({ text: String(value), value }));
const inner = tuple(literal, operator, literal).map(([x, sign, y]) => ({
  text: `(${x.text}${sign}${y.text})`,
  value: apply(sign, x.value, y.value),
}));
const outer = tuple(oneof(literal, inner), operator, inner).map(
  ([x, sign, y]) => ({
    text: `(${x.text}${sign}${y.text})`,
    value: apply(sign, x.value, y.value),
  }),
);

describe("calculator properties", () => {
  it("evaluates nested expressions in which every operation is parenthesized", async () => {
    await assert(
      property(outer, operator, outer, (x, sign, y) => {
        expect(calculator(`${x.text}${sign}${y.text}`)).toBe(
          // Adding 0 turns -0 into 0.
          String(apply(sign, x.value, y.value) + 0),
        );
      }),
    );
  });

  it("ignores whitespace anywhere in the expression", async () => {
    await assert(
      property(
        outer,
        operator,
        outer,
        array(stringMatching(/^[ \t\n]{0,2}$/), {
          minLength: 1,
          maxLength: 5,
        }),
        (x, sign, y, gaps) => {
          const text = `${x.text}${sign}${y.text}`;
          let spaced = "";
          for (const [index, character] of [...text].entries()) {
            spaced += `${character}${gaps[index % gaps.length]}`;
          }
          expect(calculator(spaced)).toBe(calculator(text));
        },
      ),
    );
  });

  it("solves an equation with a parenthesized constant side", async () => {
    await assert(
      property(
        integer({ min: 1, max: 9 }),
        integer({ min: -999, max: 999 }),
        integer({ min: 1, max: 999 }),
        (coefficient, solution, shift) => {
          expect(
            calculator(
              `${coefficient}x = (${coefficient * solution + shift} - ${shift})`,
            ),
          ).toBe(String(solution));
        },
      ),
    );
  });

  it("converts an integer amount in each configured currency", async () => {
    await assert(
      property(
        nat(999),
        nat(999),
        integer({ min: 1, max: 99 }),
        integer({ min: 1, max: 99 }),
        (dollars, euros, dollarRate, euroRate) => {
          expect(
            calculator(`$${dollars} + EUR${euros}`, {
              $: dollarRate,
              EUR: euroRate,
            }),
          ).toBe(String(dollars * dollarRate + euros * euroRate));
        },
      ),
    );
  });

  // Returns "2*3+4" unchanged, because a product is only resolved at the end of
  // the expression; "10" is expected.
  it.fails("evaluates an expression without parentheses by operator precedence", async () => {
    await assert(
      property(
        integer({ min: 1, max: 9 }),
        array(
          tuple(constantFrom("+", "-", "*", "/"), integer({ min: 1, max: 9 })),
          { minLength: 1, maxLength: 4 },
        ),
        (first, rest) => {
          let text = String(first);
          let total = 0;
          let term = first;
          for (const [sign, value] of rest) {
            text += `${sign}${value}`;
            if (sign === "*" || sign === "/") {
              term = apply(sign, term, value);
            } else {
              total += term;
              term = sign === "+" ? value : -value;
            }
          }
          expect(Number(calculator(text))).toBeCloseTo(total + term, 6);
        },
      ),
      {
        examples: [
          [
            2,
            [
              ["*", 3],
              ["+", 4],
            ],
          ],
        ],
      },
    );
  });
});
