import { orderedUnique } from "./setHelpers/orderedUnique";

/**
Extract elements that are not common between arrays
@param  {T[]} array The first array
@param  {T[]} arrays Additional arrays to compare
@returns {unknown[]} Distinct values contained in exactly one of the arrays, in order of first appearance.
Repeating a value inside one array makes no difference.
@example getArraysDiff([1, 2, 3], [2, 3, 4]); // [1, 4]
*/
export const getArraysDiff = <O, T extends unknown[] = unknown[]>(
  array: T,
  ...arrays: T[]
): O => {
  const duplicates = new Set<unknown>();
  const merged = orderedUnique<unknown>(
    [array, ...arrays].map((values) => new Set<unknown>(values)),
    undefined,
    (value) => {
      duplicates.add(value);
    },
  );
  const result: unknown[] = [];
  for (const value of merged) {
    if (!duplicates.has(value)) {
      result.push(value === 0 ? 0 : value);
    }
  }
  return result as unknown as O;
};
