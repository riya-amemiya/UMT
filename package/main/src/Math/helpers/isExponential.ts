/**
Checks whether a non-integer is so small that String(value) uses an exponent
@param {number} value Number to check
@returns {boolean} True for non-zero numbers closer to 0 than 1e-6
@example isExponential(1.5e-7); // true
@example isExponential(0.000001); // false
*/
export const isExponential = (value: number): boolean =>
  value !== 0 && Math.abs(value) < 1e-6;
