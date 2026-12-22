import { shuffle } from "./shuffle";

/**
Randomly selects a specified number of elements from an array
@param array Source array
@param count Number of elements to select, rounded down
@param allowDuplicates Whether to allow duplicate selections (default: false)
@returns Array of randomly selected elements
@example randomSelect([1, 2, 3, 4, 5], 2); // [3, 1]
*/
export const randomSelect = <T>(
  array: T[],
  count: number,
  allowDuplicates = false,
): T[] => {
  if (array.length === 0) {
    return [];
  }

  const size = Math.floor(count);
  // Stryker disable next-line EqualityOperator: exactly 80 percent can be selected either way
  if (!allowDuplicates && size > array.length * 0.8) {
    const shuffled = shuffle(array);
    shuffled.length = Math.min(size, shuffled.length);
    return shuffled;
  }

  const result: T[] = [];
  const usedIndices = new Set<number>();

  while (result.length < size) {
    const randomIndex = Math.floor(Math.random() * array.length);
    if (!allowDuplicates && usedIndices.has(randomIndex)) {
      continue;
    }

    usedIndices.add(randomIndex);
    result.push(array[randomIndex]);
  }

  return result;
};
