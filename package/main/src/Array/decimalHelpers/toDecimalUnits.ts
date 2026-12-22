import { parseDecimal } from "@/Math/helpers/parseDecimal";

/**
@internal
Converts the decimal value of a finite number to a multiple of 10 ** -scale
@param {number} value Finite number to convert
@param {number} scale Number of decimal digits, at least those of value
@returns {bigint} value * 10 ** scale
@example toDecimalUnits(1.5, 3); // 1500n
*/
export const toDecimalUnits = (value: number, scale: number): bigint => {
  const [coefficient, exponent] = parseDecimal(value);
  return coefficient * 10n ** BigInt(scale + exponent);
};
