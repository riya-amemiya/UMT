import { addition } from "./addition";
import { getDecimalScale } from "./helpers/getDecimalScale";
import { isExponential } from "./helpers/isExponential";
import { max } from "./max";
import { multiplication } from "./multiplication";

const subtractIntegers = (numbers: number[]): number => {
  let result = numbers[0];
  for (let index = 1; index < numbers.length; index++) {
    result -= numbers[index];
  }
  return result;
};

/**
Performs subtraction with arbitrary number of arguments without floating point errors
@param  {number[]} numbers Array of numbers to subtract
@returns {number} The result of the subtraction
@example subtract(0.1, 0.2); // -0.1
@example subtract(1, 0.1, 0.2); // 0.7
@description
This function handles floating point precision issues by scaling the numbers
to integers before performing subtraction, then scaling back to the original
decimal places. The first argument is the minuend, and all subsequent arguments
are subtracted from it.
*/

export const subtract = (...numbers: number[]): number => {
  if (numbers.length > 0 && numbers.every((n) => Number.isInteger(n))) {
    return subtractIntegers(numbers);
  }
  const [first, ...rest] = numbers;
  const restSum = addition(...rest);
  const z = 10 ** max(getDecimalScale(first), getDecimalScale(restSum));
  // Below 2 ** 51 addition scales both numbers to the exact integers
  if (
    isExponential(first) ||
    isExponential(restSum) ||
    max(Math.abs(first), Math.abs(restSum)) * z < 2 ** 51
  ) {
    return addition(first, -restSum);
  }

  const difference = multiplication(first, z) - multiplication(restSum, z);
  // The scaled values can overflow although the difference itself is finite
  return Number.isFinite(difference)
    ? difference / z
    : addition(first, -restSum);
};
