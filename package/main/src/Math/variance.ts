import { average } from "./average";
import { getCoefficient } from "./helpers/getCoefficient";
import { getDecimalScale } from "./helpers/getDecimalScale";
import { scaleByPowerOfTen } from "./helpers/scaleByPowerOfTen";

import { addition } from "@/Math/addition";
import { multiplication } from "@/Math/multiplication";
import { subtract } from "@/Math/subtract";

/**
Calculates the variance of a set of values
@param {number[]} values Array of numeric values
@param {boolean} [sample=false] If true, divides by n - 1 (sample variance) instead of n (population variance)
@returns {number} The variance, 0 for an empty array, or NaN for a sample of a single value
@example variance([1, 2, 3]); // 0.6666666666666666
@example variance([1, 2, 3], true); // 1
@example variance([10, 12, 23, 23, 16, 23, 21, 16]); // 24
*/
export const variance = (values: number[], sample = false): number => {
  if (values.length === 0) {
    return 0;
  }
  if (sample && values.length === 1) {
    return Number.NaN;
  }

  const avg = average(values);
  let sumSquareDiffs = 0;
  for (const value of values) {
    const diff = subtract(value, avg);
    sumSquareDiffs = addition(sumSquareDiffs, multiplication(diff, diff));
  }

  // Divided before the decimal point is restored: division() rounds
  // 0.02 / 3 to 0.006666666666666667 instead of 0.006666666666666666
  return scaleByPowerOfTen(
    getCoefficient(sumSquareDiffs) /
      (sample ? values.length - 1 : values.length),
    -getDecimalScale(sumSquareDiffs),
  );
};
