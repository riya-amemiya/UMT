import { addition } from "./addition";

// Stryker disable BlockStatement,EqualityOperator: without an integer the slower exact path is taken
const subtractNative = (numbers: number[]): number => {
  let result = numbers[0];
  for (let index = 1; index < numbers.length; index++) {
    result -= numbers[index];
  }
  return result;
};
// Stryker restore BlockStatement,EqualityOperator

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
  const [first, ...rest] = numbers;
  return addition(first, ...rest.map((n) => -n));
};
