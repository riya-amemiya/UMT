/**
@internal
Rounds a number to ten decimals. Integers are returned unchanged.
@param {number} value - Number to round
@returns {number} The rounded number
@example roundToTenDecimals(10 / 3); // 3.3333333333
*/
export const roundToTenDecimals = (value: number): number => {
  return Number.isInteger(value) ? value : Number(value.toFixed(10));
};
