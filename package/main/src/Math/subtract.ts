import { addition } from "./addition";
import { getDecimalScale } from "./helpers/getDecimalScale";
import { parseDecimal } from "./helpers/parseDecimal";

const subtractNative = (numbers: number[]): number => {
  let result = numbers[0];
  for (let index = 1; index < numbers.length; index++) {
    result -= numbers[index];
  }
  return result;
};

const toUnits = (value: number, scale: number): bigint => {
  const [coefficient, exponent] = parseDecimal(value);
  return coefficient * 10n ** BigInt(scale + exponent);
};

const subtractDecimals = (numbers: number[], scale: number): number => {
  let result = toUnits(numbers[0], scale);
  for (let index = 1; index < numbers.length; index++) {
    result -= toUnits(numbers[index], scale);
  }
  return Number(`${result}e-${scale}`);
};

/**
Performs subtraction with arbitrary number of arguments without floating point errors
@param  {number[]} numbers Array of numbers to subtract
@returns {number} The result of the subtraction
@throws {TypeError} If there are no arguments
@example subtract(0.1, 0.2); // -0.1
@example subtract(1, 0.1, 0.2); // 0.7
@description
Subtracts the decimal values of the numbers exactly and rounds the result once.
The first argument is the minuend, and all subsequent arguments are subtracted
from it.
*/
export const subtract = (...numbers: number[]): number => {
  if (numbers.length === 0) {
    throw new TypeError("subtract requires at least one number");
  }

  const native = subtractNative(numbers);
  // Stryker disable ConditionalExpression,BlockStatement,ArrowFunction: only skips the slower exact path
  if (
    Number.isSafeInteger(native) &&
    numbers.every((n) => Number.isInteger(n))
  ) {
    return native;
  }
  // Stryker restore ConditionalExpression,BlockStatement,ArrowFunction
  if (numbers.some((n) => !Number.isFinite(n))) {
    return native;
  }

  let scale = 0;
  let magnitude = 0;
  for (const number of numbers) {
    scale = Math.max(scale, getDecimalScale(number));
    magnitude += Math.abs(number);
  }
  // Below 2 ** 51 units addition scales every number to its exact integer
  // Stryker disable next-line ConditionalExpression,EqualityOperator,BlockStatement: only skips the slower exact path
  if (magnitude * 10 ** scale < 2 ** 51) {
    const [first, ...rest] = numbers;
    return addition(first, ...rest.map((n) => -n));
  }
  return subtractDecimals(numbers, scale);
};
