import { getDecimalScale } from "@/Math/helpers/getDecimalScale";
import { isExponential } from "@/Math/helpers/isExponential";
import { shiftDecimal } from "@/Math/helpers/shiftDecimal";

const addNative = (numbers: number[]): number => {
  const length = numbers.length;
  let result = 0;
  for (let index = 0; index < length; index++) {
    result += numbers[index];
  }
  return result;
};

/**
Returns the sum of an array of numbers
@param {number[]} x Array of numbers
@returns Sum of the array elements
@example sum([1, 2, 3]); // 6
*/
export const sum = (x: number[]): number => {
  const length = x.length;

  if (length === 0) {
    return 0;
  }

  // Performance: determine decimal precision once for the entire array,
  // rather than adding pairwise, which redundantly checks
  // Number.isInteger() and getDecimalScale() on every accumulator step.
  // This reduces overhead from O(n) getDecimalScale calls on the
  // accumulator to a single pass over the input values.
  let maxDecimal = 0;
  let hasExponential = false;

  for (let index = 0; index < length; index++) {
    if (Number.isInteger(x[index])) {
      continue;
    }

    const decimals = getDecimalScale(x[index]);
    if (decimals > maxDecimal) {
      maxDecimal = decimals;
    }
    hasExponential ||= isExponential(x[index]);
  }

  // Fast path: all integers, just sum directly
  if (maxDecimal === 0) {
    return addNative(x);
  }

  // Scale to integers, sum, then scale back. Numbers that print with an
  // exponent can need powers of ten that are not exact, so their decimal
  // strings are shifted instead.
  if (hasExponential) {
    let shifted = 0;
    for (let index = 0; index < length; index++) {
      shifted += shiftDecimal(x[index], maxDecimal);
    }
    return Number.isSafeInteger(shifted)
      ? shiftDecimal(shifted, -maxDecimal)
      : addNative(x);
  }

  // Single multiplication factor computed once instead of per-element.
  const scale = 10 ** maxDecimal;
  let scaled = 0;
  for (let index = 0; index < length; index++) {
    scaled += Math.round(x[index] * scale);
  }
  // The scaled values can overflow although the sum itself is finite
  return Number.isFinite(scaled) ? scaled / scale : addNative(x);
};
