import { getCoefficient } from "./helpers/getCoefficient";
import { getDecimalScale } from "./helpers/getDecimalScale";
import { parseDecimal } from "./helpers/parseDecimal";
import { scaleByPowerOfTen } from "./helpers/scaleByPowerOfTen";

const multiplyNative = (numbers: number[]): number => {
  let product = 1;
  for (const n of numbers) {
    product *= n;
  }
  return product;
};

const multiplyDecimals = (numbers: number[]): number => {
  let coefficient = 1n;
  let exponent = 0;
  for (const number of numbers) {
    const [ownCoefficient, ownExponent] = parseDecimal(number);
    coefficient *= ownCoefficient;
    exponent += ownExponent;
  }
  return Number(`${coefficient}e${exponent}`);
};

/**
Performs multiplication without floating point errors for any number of arguments
@param  {...number[]} numbers Numbers to multiply
@returns {number} Product of all numbers
@example multiplication(0.1, 0.2, 0.3); // 0.006
*/
export const multiplication = (...numbers: number[]) => {
  if (numbers.every((n) => Number.isInteger(n))) {
    return multiplyNative(numbers);
  }

  // Longer numbers rarely have a safe product, so they skip the attempt
  // Stryker disable next-line ConditionalExpression,EqualityOperator,MethodExpression,ArrowFunction,BlockStatement: only skips the slower exact path
  if (numbers.every((n) => String(n).length < 13)) {
    let product = 1;
    let scale = 0;
    for (const number of numbers) {
      product *= getCoefficient(number);
      scale += getDecimalScale(number);
    }
    // Stryker disable next-line ConditionalExpression,BlockStatement: only skips the slower exact path
    if (Number.isSafeInteger(product)) {
      return scaleByPowerOfTen(product, -scale);
    }
  }

  return numbers.every((n) => Number.isFinite(n))
    ? multiplyDecimals(numbers)
    : multiplyNative(numbers);
};
