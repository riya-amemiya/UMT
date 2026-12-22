/**
Gets the number of decimal digits of a number, including numbers that print
with an exponent
@param {number} value Number to check
@returns {number} Smallest n >= 0 for which value * 10 ** n is an integer
@example getDecimalScale(1.23); // 2
@example getDecimalScale(1.5e-7); // 8
@example getDecimalScale(1.23e21); // 0
*/
export const getDecimalScale = (value: number): number => {
  const string_ = String(value);
  const dotIndex = string_.indexOf(".");
  const exponentIndex = string_.indexOf("e");
  if (exponentIndex === -1) {
    return dotIndex === -1 ? 0 : string_.length - dotIndex - 1;
  }
  const mantissaScale = dotIndex === -1 ? 0 : exponentIndex - dotIndex - 1;
  return Math.max(mantissaScale - Number(string_.slice(exponentIndex + 1)), 0);
};
