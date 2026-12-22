import { toDecimalUnits } from "../decimalHelpers/toDecimalUnits";

import { getDecimalScale } from "@/Math/helpers/getDecimalScale";

/**
Counts the steps from start that come before end. The positions are compared
with their decimal values, and one that differs from end only by floating
point noise of the arguments counts as end.
@param {number} start Starting number
@param {number} end Ending number (exclusive)
@param {number} step Step value, not 0
@returns {number} Number of steps, 0 when step points away from end
@example getRangeLength(0, 10, 3); // 4
@example getRangeLength(0.01, 16.01, 1); // 16
@example getRangeLength(0, 0.1 * 3, 0.1); // 3
*/
export const getRangeLength = (
  start: number,
  end: number,
  step: number,
): number => {
  const quotient = (end - start) / step;
  const isStepInteger = Number.isInteger(step);
  // More than the rounding errors of the quotient and the noise below
  const margin =
    // Stryker disable next-line ConditionalExpression: only skips the slower exact path
    isStepInteger && Number.isInteger(start) && Number.isInteger(end)
      ? 0
      : (1e-14 * (Math.abs(start) + Math.abs(end))) / Math.abs(step);
  const least = Math.ceil(quotient - margin);
  // NaN, which infinite arguments lead to, has to return here, too
  // Stryker disable next-line EqualityOperator: only skips the slower exact path
  if (!(Math.ceil(quotient + margin) > least)) {
    return Math.max(least, 0);
  }

  const scale = Math.max(
    getDecimalScale(start),
    getDecimalScale(end),
    getDecimalScale(step),
  );
  const distanceUnits =
    toDecimalUnits(end, scale) - toDecimalUnits(start, scale);
  const stepUnits = toDecimalUnits(step, scale);
  const steps = Number(distanceUnits / stepUnits);
  const rest = Number(`${distanceUnits % stepUnits}e-${scale}`) / step;
  // Integers are exact unless decimal steps lead from or to them
  const noiseOf = (value: number) =>
    isStepInteger && Number.isInteger(value)
      ? 0
      : 2 * Number.EPSILON * Math.abs(value);
  const noise = (noiseOf(start) + noiseOf(end)) / Math.abs(step);
  // Stryker disable next-line EqualityOperator: a rest as large as the noise can count either way
  return Math.max(rest > noise ? steps + 1 : steps, 0);
};
