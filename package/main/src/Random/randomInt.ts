/**
Returns a random integer in the closed interval `[min, max]`.
@param {number} min - Inclusive lower bound
@param {number} max - Inclusive upper bound
@returns {number} Random integer
@example
randomInt(1, 6); // 1, 2, 3, 4, 5, or 6
*/
export const randomInt = (min: number, max: number): number => {
  const lo = Math.ceil(min);
  const hi = Math.floor(max);
  const count = hi - lo + 1;
  // The bounds are so large then that every result is an integer.
  return count === Number.POSITIVE_INFINITY
    ? (Math.random() * (hi / 2 - lo / 2) + lo / 2) * 2
    : Math.floor(Math.random() * count) + lo;
};
