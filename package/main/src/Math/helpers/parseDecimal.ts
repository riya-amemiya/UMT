/**
Splits a finite number into the integer and the power of ten that its
shortest decimal string stands for
@param {number} value Finite number to split
@returns {[bigint, number]} Coefficient and exponent, value = coefficient * 10 ** exponent
@example parseDecimal(1.23); // [123n, -2]
@example parseDecimal(1.5e-7); // [15n, -8]
@example parseDecimal(1.5e21); // [15n, 20]
*/
export const parseDecimal = (value: number): [bigint, number] => {
  const string_ = String(value);
  const exponentIndex = string_.indexOf("e");
  const mantissa =
    exponentIndex === -1 ? string_ : string_.slice(0, exponentIndex);
  const exponent =
    exponentIndex === -1 ? 0 : Number(string_.slice(exponentIndex + 1));
  const pointIndex = mantissa.indexOf(".");
  if (pointIndex === -1) {
    return [BigInt(mantissa), exponent];
  }
  const fraction = mantissa.slice(pointIndex + 1);
  return [
    BigInt(mantissa.slice(0, pointIndex) + fraction),
    exponent - fraction.length,
  ];
};
