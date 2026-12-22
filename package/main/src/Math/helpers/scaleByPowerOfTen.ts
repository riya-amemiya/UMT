import { shiftDecimal } from "./shiftDecimal";

/**
Multiplies a number by a power of ten with a single rounding. Powers up to
10 ** 22 are exact, so only larger ones need the decimal string.
@param {number} value Number to scale
@param {number} exponent Exponent of the power of ten, may be negative
@returns {number} value * 10 ** exponent
@example scaleByPowerOfTen(15, -1); // 1.5
@example scaleByPowerOfTen(15, -31); // 1.5e-30
*/
export const scaleByPowerOfTen = (value: number, exponent: number): number => {
  if (Math.abs(exponent) > 22) {
    return shiftDecimal(value, exponent);
  }
  // Stryker disable next-line EqualityOperator: dividing and multiplying by 1 are the same
  return exponent < 0 ? value / 10 ** -exponent : value * 10 ** exponent;
};
