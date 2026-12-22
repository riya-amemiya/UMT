import { getDecimalScale } from "./helpers/getDecimalScale";
import { isExponential } from "./helpers/isExponential";
import { shiftDecimal } from "./helpers/shiftDecimal";

import { isDouble } from "@/Validate/isDouble";

/**
Greatest Common Divisor (GCD)
@param  {number} x First number
@param  {number} y Second number
@param  {number[]} z Additional numbers (optional)
@returns number The GCD of all input numbers, or NaN when the GCD of non-zero
numbers involves NaN or Infinity
@example gcd(12, 18); // 6
*/
export const gcd = (x: number, y: number, ...z: number[]) => {
  if (Number.isInteger(x) && Number.isInteger(y)) {
    const xi = Math.abs(x);
    const yi = Math.abs(y);
    if (xi === 0) {
      return yi;
    }
    if (yi === 0) {
      return xi;
    }
    if (z.length === 0) {
      return gcdPair(xi, yi);
    }
    if (z.every((n) => Number.isInteger(n))) {
      let result = gcdPair(xi, yi);
      for (const n of z) {
        result = gcdPair(result, Math.abs(n));
      }
      return result;
    }
  }

  const allNumbers = [x, y, ...z];

  const hasDecimals = allNumbers.some((number_) => isDouble(number_, false));

  if (hasDecimals) {
    const maxDecimalPlaces = Math.max(
      ...allNumbers.map((number_) => getDecimalScale(number_)),
    );
    const multiplier = 10 ** maxDecimalPlaces;
    const hasExponential = allNumbers.some((number_) => isExponential(number_));

    const scaledNumbers = allNumbers.map((number_) =>
      hasExponential
        ? shiftDecimal(number_, maxDecimalPlaces)
        : Math.round(number_ * multiplier),
    );
    const result = gcdInteger(
      scaledNumbers[0],
      scaledNumbers[1],
      ...scaledNumbers.slice(2),
    );

    return hasExponential
      ? shiftDecimal(result, -maxDecimalPlaces)
      : result / multiplier;
  }

  return gcdInteger(x, y, ...z);
};

const gcdPair = (a: number, b: number): number => {
  let x = a;
  let y = b;
  while (y > 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  // y is NaN instead of 0 when a value is not finite
  return y === 0 ? x : y;
};

const gcdInteger = (x: number, y: number, ...z: number[]) => {
  let copyX = Math.abs(Math.round(x));
  const copyY = Math.abs(Math.round(y));

  if (copyX === 0) {
    return copyY;
  }
  if (copyY === 0) {
    return copyX;
  }

  copyX = gcdPair(copyX, copyY);
  for (const element of z) {
    copyX = gcdPair(copyX, Math.abs(Math.round(element)));
  }

  return copyX;
};
