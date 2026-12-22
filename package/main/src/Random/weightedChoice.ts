export interface WeightedItem<T> {
  value: T;
  weight: number;
}

// Small enough for the sum of the longest array of the largest numbers, and a
// power of two, so that it keeps the ratios of the weights.
const OVERFLOW_SCALE = 2 ** -53;

/**
Returns a random element using cumulative weights and binary search.
Items with non-positive weights are skipped from the pool.

@template T - Element type
@param {readonly WeightedItem<T>[]} items - Items with non-negative weights
@returns {T} A randomly selected element
@throws {TypeError} If no item has a positive weight
@example
weightedChoice([{ value: "a", weight: 1 }, { value: "b", weight: 4 }]);
*/
export const weightedChoice = <T>(items: readonly WeightedItem<T>[]): T => {
  const cumulative: number[] = [];
  let total = 0;
  for (const item of items) {
    // Stryker disable next-line EqualityOperator: adding 0 changes nothing
    if (item.weight > 0) {
      total += item.weight;
    }
    cumulative.push(total);
  }
  if (total === 0) {
    throw new TypeError("weightedChoice needs an item with a positive weight");
  }
  if (total === Number.POSITIVE_INFINITY) {
    return weightedChoice(
      items.map(({ value, weight }) => ({
        value,
        weight: Math.min(weight, Number.MAX_VALUE) * OVERFLOW_SCALE,
      })),
    );
  }
  const target = Math.random() * total;
  let lo = 0;
  let hi = cumulative.length - 1;
  while (lo < hi) {
    // Stryker disable next-line BitwiseOperator: no array is that long
    const mid = (lo + hi) >>> 1;
    if (cumulative[mid] <= target) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return items[lo].value;
};
