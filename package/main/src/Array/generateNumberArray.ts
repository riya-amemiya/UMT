import { toDecimalUnits } from "./decimalHelpers/toDecimalUnits";

import { addition } from "@/Math/addition";
import { getDecimalScale } from "@/Math/helpers/getDecimalScale";
import { subtract } from "@/Math/subtract";

/**
Generates an array of numbers with the specified length
Without random, the values are evenly spaced from min to max. Each of them is
calculated with the decimal values of min and max and rounded once.
With random, every value is a whole number of steps of 1 above the smaller
limit and at most the larger one.
@param length The length of the array
@param min The minimum value (default: 0)
@param max The maximum value (default: length - 1)
@param random Whether to generate random values (default: false)
@returns Array of numbers
@example generateNumberArray(5); // [0, 1, 2, 3, 4]
@example generateNumberArray(5, 10, 14); // [10, 11, 12, 13, 14]
*/
export const generateNumberArray = (
  length: number,
  min = 0,
  max?: number,
  random = false,
): number[] => {
  const actualLength = Math.floor(length);
  // Stryker disable next-line EqualityOperator: a length of 0 gives [] below, too
  if (actualLength <= 0) {
    return [];
  }
  if (actualLength === 1) {
    return [min];
  }

  const actualMax = max ?? actualLength - 1;
  // Stryker disable next-line ArrayDeclaration: the length only reserves memory
  const result = new Array<number>(actualLength);

  const isIntegerInputs =
    // Stryker disable next-line ConditionalExpression: false only takes the slower paths
    Number.isSafeInteger(min) && Number.isSafeInteger(actualMax);

  if (random) {
    const low = Math.min(min, actualMax);
    const high = Math.max(min, actualMax);
    // Stryker disable next-line ConditionalExpression,BlockStatement: only skips addition
    if (isIntegerInputs) {
      const range = high - low + 1;
      for (let index = 0; index < actualLength; index++) {
        result[index] = Math.floor(Math.random() * range) + low;
      }
      return result;
    }
    const range = Math.floor(subtract(high, low)) + 1;
    for (let index = 0; index < actualLength; index++) {
      result[index] = addition(Math.floor(Math.random() * range), low);
    }
    return result;
  }

  const steps = actualLength - 1;
  const range = actualMax - min;
  // Stryker disable ConditionalExpression,BlockStatement,ArithmeticOperator: only skips the slower general paths
  if (isIntegerInputs && Number.isSafeInteger(range) && range % steps === 0) {
    // Stryker restore ConditionalExpression,BlockStatement,ArithmeticOperator
    const step = range / steps;
    for (let index = 0; index < actualLength; index++) {
      result[index] = min + index * step;
    }
    return result;
  }

  const scale = Math.max(getDecimalScale(min), getDecimalScale(actualMax));
  const factor = 10 ** scale;
  const divisor = factor * steps;
  const magnitude = Math.abs(min) + Math.abs(actualMax);
  // Below 2 ** 50 the numerators and the divisor are exact integers, so every
  // value is rounded only once
  if (
    !(Number.isFinite(min) && Number.isFinite(actualMax)) ||
    // Stryker disable next-line ConditionalExpression,EqualityOperator: only skips the slower exact path
    (magnitude + 1) * divisor < 2 ** 50
  ) {
    const minUnits = Math.round(min * factor);
    const rangeUnits = Math.round(actualMax * factor) - minUnits;
    for (let index = 0; index < actualLength; index++) {
      result[index] = (minUnits * steps + index * rangeUnits) / divisor;
    }
    return result;
  }

  const minUnits = toDecimalUnits(min, scale);
  const rangeUnits = toDecimalUnits(actualMax, scale) - minUnits;
  let numerator = minUnits * BigInt(steps);
  for (let index = 0; index < actualLength; index++) {
    // 30 more digits than the units keep the quotient precise
    const digits = (numerator * 10n ** 30n) / BigInt(steps);
    result[index] = Number(`${digits}e-${scale + 30}`);
    numerator += rangeUnits;
  }
  return result;
};
