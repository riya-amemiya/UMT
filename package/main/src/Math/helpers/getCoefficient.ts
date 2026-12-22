import { isExponential } from "./isExponential";

/**
Gets the integer that remains when the decimal point of a number is removed,
which is value * 10 ** getDecimalScale(value)
@param {number} value Number to convert
@returns {number} Integer coefficient
@example getCoefficient(1.23); // 123
@example getCoefficient(1.5e-7); // 15
@example getCoefficient(1.23e21); // 1.23e21
*/
export const getCoefficient = (value: number): number => {
  const string_ = String(value);
  if (isExponential(value)) {
    return Number(string_.slice(0, string_.indexOf("e")).replace(".", ""));
  }
  return string_.includes("e") ? value : Number(string_.replace(".", ""));
};
