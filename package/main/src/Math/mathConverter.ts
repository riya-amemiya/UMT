import { mathSeparator } from "./mathSeparator";

/**
Expands square of n into a sum of simpler multiplications
@param {string} equation - Mathematical expression to convert
@returns {string} Converted expression
@example mathConverter("1250*1250"); // "1500*1000+400*100+200*100+50*50"
@description
This function converts expressions like n^2 or n*n into a sum of simpler multiplications
using the distributive property. For example, 1250² is converted to
(1000 + 200 + 50)² = 1500*1000 + 400*100 + 200*100 + 50*50.
*/
export const mathConverter = (equation: string): string => {
  const multiplicationOrExponentiation =
    /(?<!\d)\d+(?:\.\d*)?[*^]\d+(?:\.\d*)?/.exec(equation);

  if (!multiplicationOrExponentiation) {
    return equation;
  }

  const [operand1, operator, operand2] =
    multiplicationOrExponentiation[0].split(/(\*|\^)/, 3);

  if (operand1 !== operand2 && operator !== "^") {
    return equation;
  }

  const [primary, remainder] = mathSeparator(operand1);

  if (!primary) {
    return equation;
  }

  return `${Number(operand1) + remainder}*${primary}+${
    remainder <= 100
      ? `${remainder}*${remainder}`
      : mathConverter(`${remainder}*${remainder}`)
  }`;
};
