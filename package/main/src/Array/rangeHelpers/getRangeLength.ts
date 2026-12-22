/**
Counts the steps from start that come before end. A decimal position that
differs from end only by floating point noise counts as end.
@param {number} start Starting number
@param {number} end Ending number (exclusive)
@param {number} step Step value, not 0
@returns {number} Number of steps, 0 when step points away from end
@example getRangeLength(0, 10, 3); // 4
@example getRangeLength(0.01, 16.01, 1); // 16
*/
export const getRangeLength = (
  start: number,
  end: number,
  step: number,
): number => {
  const distance = end - start;
  // Bound for the rounding errors of the arguments, distance and quotient
  const noise =
    Number.isInteger(start) && Number.isInteger(end) && Number.isInteger(step)
      ? 0
      : 2 * Number.EPSILON * (Math.abs(start) + Math.abs(end));
  return Math.max(Math.ceil((distance - Math.sign(step) * noise) / step), 0);
};
