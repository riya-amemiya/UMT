import { convertCurrency } from "./convertCurrency";
import { findCurrencySymbol } from "./findCurrencySymbol";

import { addition } from "@/Math/addition";
import { division } from "@/Math/division";
import { multiplication } from "@/Math/multiplication";
import { subtract } from "@/Math/subtract";

// An operator resolves every waiting operator whose waiting power is at least
// its own arriving power. "^" arrives stronger than it waits, which makes it
// right associative. The empty string is the end of the expression.
const arrivingPowers: Record<string, number> = {
  "": 1,
  ")": 1,
  "+": 1,
  "-": 1,
  "*": 2,
  "/": 2,
  "^": 4,
};

// An opening parenthesis waits together with the sign in front of it.
const waitingPowers: Record<string, number> = {
  "+(": 0,
  "-(": 0,
  "+": 1,
  "-": 1,
  "*": 2,
  "/": 2,
  "^": 3,
};

const skipDigits = (text: string, start: number): number => {
  let index = start;
  while (text[index] >= "0" && text[index] <= "9") {
    index++;
  }
  return index;
};

const findNumberEnd = (text: string, start: number): number => {
  let end = skipDigits(text, start);
  if (text[end] === ".") {
    end = skipDigits(text, end + 1);
  }
  if (end > start && (text[end] === "e" || text[end] === "E")) {
    // A sign or the first digit follows. Anything else makes the operand NaN.
    return skipDigits(text, end + 2);
  }
  return end;
};

const applyOperator = (operator: string, x: number, y: number): number => {
  switch (operator) {
    case "+": {
      return addition(x, y);
    }
    case "-": {
      return subtract(x, y);
    }
    case "*": {
      return multiplication(x, y);
    }
    case "/": {
      return division(x, y);
    }
    default: {
      // NaN ** 0 is 1, which would hide a failed operand.
      return Number.isNaN(x) ? x : x ** y;
    }
  }
};

/**
@internal
Evaluates an arithmetic expression in a single pass with explicit stacks, so
that the time is linear and deep nesting cannot overflow the call stack.
"^" binds before "*" and "/", which bind before "+" and "-". Chains of "^" are
resolved from the right, all others from the left. A sign belongs to its
operand ("-2^2" is 4), except that a minus followed by a minus is a plus.
@param {string} expression - Expression without whitespace
@param {object} rates - Object mapping currency symbols to conversion rates
@returns {number} The result, or NaN if the expression cannot be evaluated
@example evaluateExpression("2*(3+4)"); // 14
*/
export const evaluateExpression = <T extends Record<string, string | number>>(
  expression: string,
  rates?: T,
): number => {
  // Stryker disable ArrayDeclaration: an element is only read after it was written
  const values: number[] = [];
  const operators: string[] = [];
  // Stryker restore ArrayDeclaration
  let valueCount = 0;
  let operatorCount = 0;
  let index = 0;
  let sign = 1;
  let expectsOperand = true;

  while (true) {
    const character = expression.charAt(index);

    if (expectsOperand) {
      let end = findNumberEnd(expression, index);
      let operand = expression.slice(index, end);
      if (rates && operand === "") {
        const amountStart =
          index + findCurrencySymbol(expression, index, rates).length;
        end = findNumberEnd(expression, amountStart);
        operand =
          end > amountStart
            ? convertCurrency(expression.slice(index, end), rates)
            : "";
      }

      if (operand !== "") {
        values[valueCount++] = sign * Number(operand);
        sign = 1;
        index = end;
        expectsOperand = false;
      } else if (character === "(") {
        operators[operatorCount++] =
          sign === 1
            ? // Stryker disable next-line StringLiteral: the empty string has no waiting power and stays on the stack too
              "+("
            : "-(";
        sign = 1;
        index++;
      } else if (character === "+" || character === "-") {
        sign = character === "-" ? -sign : sign;
        index++;
      } else {
        return Number.NaN;
      }
      continue;
    }

    const arrivingPower = arrivingPowers[character];
    if (arrivingPower === undefined) {
      return Number.NaN;
    }

    while (
      // Stryker disable next-line ConditionalExpression,EqualityOperator: only avoids reading before the first operator
      operatorCount > 0 &&
      waitingPowers[operators[operatorCount - 1]] >= arrivingPower
    ) {
      operatorCount--;
      valueCount--;
      values[valueCount - 1] = applyOperator(
        operators[operatorCount],
        values[valueCount - 1],
        values[valueCount],
      );
    }

    if (character === "") {
      return operatorCount === 0 ? values[0] : Number.NaN;
    }

    if (character === ")") {
      if (operatorCount === 0) {
        return Number.NaN;
      }
      operatorCount--;
      if (operators[operatorCount] === "-(") {
        values[valueCount - 1] = -values[valueCount - 1];
      }
      index++;
    } else {
      const isDoubleMinus = character === "-" && expression[index + 1] === "-";
      operators[operatorCount++] = isDoubleMinus ? "+" : character;
      index += isDoubleMinus ? 2 : 1;
      expectsOperand = true;
    }
  }
};
