import { toDecimalUnits } from "./decimalHelpers/toDecimalUnits";

import { getDecimalScale } from "@/Math/helpers/getDecimalScale";

const sumScaled = (numbers: number[], factor: number): number => {
  const length = numbers.length;
  let total = 0;
  for (let index = 0; index < length; index++) {
    total += Math.round(numbers[index] * factor);
  }
  return total / factor;
};

const sumExact = (numbers: number[], scale: number): number => {
  let total = 0n;
  for (const number of numbers) {
    total += toDecimalUnits(number, scale);
  }
  return Number(`${total}e-${scale}`);
};

/**
Returns the sum of an array of numbers
Adds the decimal values of the numbers exactly and rounds the result once.
@param {number[]} x Array of numbers
@returns Sum of the array elements
@example sum([1, 2, 3]); // 6
@example sum([0.1, 0.2]); // 0.3
*/
export const sum = (x: number[]): number => {
  const length = x.length;
  let native = 0;
  let magnitude = 0;
  let scale = 0;
  let allFinite = true;
  for (let index = 0; index < length; index++) {
    const number = x[index];
    native += number;
    magnitude += Math.abs(number);
    // Stryker disable next-line ConditionalExpression,BlockStatement: integers have no decimals and are finite
    if (Number.isInteger(number)) {
      continue;
    }
    scale = Math.max(scale, getDecimalScale(number));
    allFinite &&= Number.isFinite(number);
  }

  // Stryker disable next-line ConditionalExpression,EqualityOperator: only skips the slower paths
  if (!allFinite || (scale === 0 && magnitude <= Number.MAX_SAFE_INTEGER)) {
    return native;
  }
  // Powers of ten are exact up to 10 ** 22, and below 2 ** 50 Math.round
  // restores every scaled number exactly
  const factor = 10 ** scale;
  // Stryker disable next-line ConditionalExpression,EqualityOperator: only skips the slower exact path
  return scale <= 22 && magnitude * factor < 2 ** 50
    ? sumScaled(x, factor)
    : sumExact(x, scale);
};
