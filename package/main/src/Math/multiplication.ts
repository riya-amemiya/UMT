import { getCoefficient } from "./helpers/getCoefficient";
import { getDecimalScale } from "./helpers/getDecimalScale";
import { isExponential } from "./helpers/isExponential";
import { scaleByPowerOfTen } from "./helpers/scaleByPowerOfTen";

const multiplyNative = (numbers: number[]): number => {
  let product = 1;
  for (const n of numbers) {
    product *= n;
  }
  return product;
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

  let product = 1;
  let scale = 0;
  let hasExponential = false;
  for (const number of numbers) {
    product *= getCoefficient(number);
    scale += getDecimalScale(number);
    hasExponential ||= isExponential(number);
  }

  if (Number.isSafeInteger(product)) {
    return scaleByPowerOfTen(product, -scale);
  }

  // The scaled values can overflow although the product itself is finite
  const divisor = 10 ** scale;
  return hasExponential ||
    !Number.isFinite(product) ||
    !Number.isFinite(divisor)
    ? multiplyNative(numbers)
    : product / divisor;
};
