import { mathSeparator } from "./mathSeparator";

// The value of the expression only stays the same if the square is a whole term
// of a sum and is not subtracted, because the expansion is a sum itself.
const isAddedTerm = (before: string, after: string): boolean => {
  return (
    // The "+" of "2*+5" or "-+5" is a sign and the one of "1e+5" an exponent
    /(?:^|[(=]|(?<![-+*/^]|[\d.]e)\+)$/i.test(before.replaceAll(/\s/g, "")) &&
    /^\s*(?:[-+)=]|$)/.test(after)
  );
};

/**
Expands square of n into a sum of simpler multiplications
@param {string} equation - Mathematical expression to convert
@returns {string} Converted expression
@example mathConverter("1250*1250"); // "1500*1000+400*100+200*100+50*50"
@example mathConverter("1+12^2"); // "1+14*10+2*2"
@example mathConverter("10^3"); // "10^3"
@description
This function converts expressions like n^2 or n*n into a sum of simpler multiplications
using the distributive property. For example, 1250² is converted to
(1000 + 200 + 50)² = 1500*1000 + 400*100 + 200*100 + 50*50.

Only the first product or power of two numbers is converted. The expression is
returned unchanged if that is not a square, or if the square is subtracted or is an
operand of "*", "/" or "^", where a sum would change the value.
*/
export const mathConverter = (equation: string): string => {
  const match = /(?<!\d)(\d+(?:\.\d*)?)([*^])(\d+(?:\.\d*)?)/.exec(equation);
  if (!match) {
    return equation;
  }

  const [square, operand1, operator, operand2] = match;
  if (operator === "^" ? Number(operand2) !== 2 : operand1 !== operand2) {
    return equation;
  }

  const [primary, remainder] = mathSeparator(operand1);
  const before = equation.slice(0, match.index);
  const after = equation.slice(match.index + square.length);
  if (!(primary && isAddedTerm(before, after))) {
    return equation;
  }

  const expansion = `${Number(operand1) + remainder}*${primary}+${
    remainder <= 100
      ? `${remainder}*${remainder}`
      : mathConverter(`${remainder}*${remainder}`)
  }`;

  // "5*5" expands to "5*5+0*0", which must not grow when it is converted again
  return equation.startsWith(expansion, match.index)
    ? equation
    : `${before}${expansion}${after}`;
};
