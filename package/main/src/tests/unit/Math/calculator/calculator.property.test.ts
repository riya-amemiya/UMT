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

interface Term {
  text: string;
  value: number;
  // 1 for a sum or difference, 2 for a product, 3 for a number
  power: number;
}

const operator = constantFrom("+", "-", "*");
const literal = integer({ min: -4, max: 4 }).map(
  (value): Term => ({ text: String(value), value, power: 3 }),
);

// Writes parentheses only where the precedence of the operators requires them.
const wrap = ({ text, power }: Term, minimum: number) =>
  power < minimum ? `(${text})` : text;
const combine = ([x, sign, y]: [Term, string, Term]): Term => {
  const power = sign === "*" ? 2 : 1;
  return {
    text: `${wrap(x, power)}${sign}${wrap(y, sign === "+" ? 1 : power + 1)}`,
    value: apply(sign, x.value, y.value),
    power,
  };
};

const inner = tuple(literal, operator, literal).map(combine);
const outer = tuple(oneof(literal, inner), operator, inner).map(combine);

describe("calculator properties", () => {
  it("evaluates nested expressions with signs and only the necessary parentheses", async () => {
    await assert(
      property(outer, operator, outer, (x, sign, y) => {
        const { text, value } = combine([x, sign, y]);
        // Adding 0 turns -0 into 0.
        expect(calculator(text)).toBe(String(value + 0));
      }),
    );
  });

  it("ignores parentheses around the whole expression", async () => {
    await assert(
      property(outer, nat(5), (x, depth) => {
        expect(
          calculator(`${"(".repeat(depth)}${x.text}${")".repeat(depth)}`),
        ).toBe(calculator(x.text));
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
          const { text } = combine([x, sign, y]);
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

  it("converts an amount in each configured currency", async () => {
    await assert(
      property(
        nat(999),
        nat(999),
        integer({ min: 1, max: 99 }),
        integer({ min: 1, max: 99 }),
        (dollars, euros, dollarRate, euroRate) => {
          expect(
            calculator(`$${dollars / 10} + EUR${euros / 10}`, {
              $: dollarRate,
              EUR: euroRate,
            }),
          ).toBe(String((dollars * dollarRate + euros * euroRate) / 10));
        },
      ),
    );
  });

  it("evaluates an expression without parentheses by operator precedence", async () => {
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
