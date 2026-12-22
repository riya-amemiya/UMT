/**
Moves the decimal point of a number, rounding only once for any exponent.
Powers of ten beyond 10 ** 22 are not exact, so the shift is done on the
decimal string.
@param {number} value Number to shift
@param {number} exponent Number of digits to shift, negative to the left
@returns {number} value * 10 ** exponent
@example shiftDecimal(15, -30); // 1.5e-29
@example shiftDecimal(1.5e-29, 30); // 15
*/
export const shiftDecimal = (value: number, exponent: number): number => {
  if (value === 0 || !Number.isFinite(value)) {
    return value;
  }
  const [mantissa, ownExponent = "0"] = String(value).split("e", 2);
  return Number(`${mantissa}e${Number(ownExponent) + exponent}`);
};
