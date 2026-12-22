import {
  array,
  assert,
  constantFrom,
  integer,
  nat,
  property,
  stringMatching,
  tuple,
} from "fast-check";

import { calculator } from "@/Math/calculator";
import { mathConverter } from "@/Math/mathConverter";

const evaluate = (sumOfProducts: string) => {
  let total = 0n;
  for (const term of sumOfProducts.split("+")) {
    const [left, right] = term.split("*");
    total += BigInt(left) * BigInt(right);
  }
  return total;
};

describe("mathConverter properties", () => {
  it("keeps the value of a square written as a product or a power", async () => {
    await assert(
      property(
        integer({ min: 1, max: 1_000_000_000 }),
        constantFrom("*", "^"),
        (n, operator) => {
          expect(
            evaluate(
              mathConverter(`${n}${operator}${operator === "*" ? n : 2}`),
            ),
          ).toBe(BigInt(n) ** 2n);
        },
      ),
    );
  });

  it("leaves only products by one digit, by a power of ten or squares up to 100", async () => {
    await assert(
      property(integer({ min: 1, max: 1_000_000_000 }), (n) => {
        for (const term of mathConverter(`${n}*${n}`).split("+")) {
          const [left, right] = term.split("*");
          expect(
            /^(?:\d|10+)$/.test(right) ||
              (left === right && Number(left) <= 100),
          ).toBe(true);
        }
      }),
    );
  });

  it("returns its own output unchanged", async () => {
    await assert(
      property(integer({ min: 1, max: 1_000_000_000 }), (n) => {
        const converted = mathConverter(`${n}*${n}`);
        expect(mathConverter(converted)).toBe(converted);
      }),
    );
  });

  it("keeps the value of an expression around the square", async () => {
    const operand = integer({ min: 0, max: 99 }).map((value) => `${value}`);
    const piece = constantFrom("+", "-", "*", "/", "(", ")", " ");
    const square = integer({ min: 0, max: 999 }).chain((n) =>
      constantFrom(`${n}*${n}`, `${n}^2`),
    );
    const part = tuple(piece, piece, operand).map((parts) => parts.join(""));
    await assert(
      property(
        operand,
        array(part, { maxLength: 2 }),
        piece,
        square,
        array(part, { maxLength: 2 }),
        (first, left, operator, middle, right) => {
          const equation = `${first}${left.join("")}${operator}${middle}${right.join("")}`;
          const converted = mathConverter(equation);
          const value = Number(calculator(equation));
          if (converted !== equation && Number.isFinite(value)) {
            expect(Number(calculator(converted))).toBeCloseTo(value, 3);
          }
        },
      ),
      { numRuns: 1000 },
    );
  });

  it("does not change products of different numbers or text without an operator", async () => {
    await assert(
      property(
        nat(),
        integer({ min: 1 }),
        stringMatching(/^[a-z0-9 +-]*$/),
        (n, difference, text) => {
          expect(mathConverter(`${n}*${n + difference}`)).toBe(
            `${n}*${n + difference}`,
          );
          expect(mathConverter(text)).toBe(text);
        },
      ),
    );
  });
});
