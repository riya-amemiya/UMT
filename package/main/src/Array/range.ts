import { toDecimalUnits } from "./decimalHelpers/toDecimalUnits";
import { getRangeLength } from "./rangeHelpers/getRangeLength";

import { getDecimalScale } from "@/Math/helpers/getDecimalScale";

/**
Generates an array of sequential numbers
Each value is start + index * step, calculated with the decimal values of the
arguments and rounded once.
@param start Starting number
@param end Ending number (if omitted, generates array from 0 to start)
@param step Step value (defaults to 1)
@returns Array of sequential numbers
@example range(5); // [0, 1, 2, 3, 4]
@example range(2, 10, 2); // [2, 4, 6, 8]
@example range(0, 0.5, 0.1); // [0, 0.1, 0.2, 0.3, 0.4]
*/
const range = (start: number, end?: number, step = 1) => {
  if (step === 0) {
    return [];
  }

  const actualStart = end === undefined ? 0 : start;
  const actualEnd = end ?? start;

  const length = getRangeLength(actualStart, actualEnd, step);
  // Stryker disable next-line ConditionalExpression,BlockStatement: only skips the calculation
  if (length === 0) {
    return [];
  }

  // Stryker disable next-line ArrayDeclaration: the length only reserves memory
  const array = new Array<number>(length);
  const scale = Math.max(getDecimalScale(actualStart), getDecimalScale(step));
  const factor = 10 ** scale;
  const magnitude = Math.abs(actualStart) + length * Math.abs(step);

  // Powers of ten are exact up to 10 ** 22, and below 2 ** 50 Math.round
  // restores every scaled number exactly
  // Stryker disable next-line ConditionalExpression,EqualityOperator,BlockStatement: only skips the slower exact path
  if (scale <= 22 && magnitude * factor < 2 ** 50) {
    // 0 + turns a start of -0 into 0
    const startUnits = 0 + Math.round(actualStart * factor);
    const stepUnits = Math.round(step * factor);
    for (let index = 0; index < length; index++) {
      array[index] = (startUnits + index * stepUnits) / factor;
    }
    return array;
  }

  let units = toDecimalUnits(actualStart, scale);
  const stepUnits = toDecimalUnits(step, scale);
  for (let index = 0; index < length; index++) {
    array[index] = Number(`${units}e-${scale}`);
    units += stepUnits;
  }
  return array;
};
export { range };
