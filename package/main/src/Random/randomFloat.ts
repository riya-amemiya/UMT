const previousDouble = (value: number): number => {
  const halfStep = Math.max(
    Math.abs(value) * (Number.EPSILON / 2),
    Number.MIN_VALUE,
  );
  const lower = value - halfStep;
  // Half a step can round back to the value itself.
  return lower < value ? lower : value - 2 * halfStep;
};

/**
Returns a random float in the half-open interval `[min, max)`.
@param {number} min - Inclusive lower bound
@param {number} max - Exclusive upper bound
@returns {number} Random float
@example
randomFloat(0, 1); // 0.000... up to but not including 1
*/
export const randomFloat = (min: number, max: number): number => {
  const width = max - min;
  const value =
    width === Number.POSITIVE_INFINITY
      ? (Math.random() * (max / 2 - min / 2) + min / 2) * 2
      : Math.random() * width + min;
  // Rounding can carry the sum up to max or slightly above it.
  return value >= max && min < max ? previousDouble(max) : value;
};
