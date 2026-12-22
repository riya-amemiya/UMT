import type { CompareFunction } from "$/array/compareFunction";
import { compareFunctionDefault } from "@/Array/compareFunctionDefault";
import { quickSort } from "@/Array/quickSort";

/**
Quick sort implementation for arrays
@template T Type of array elements
@param {T[]} array Input array to sort
@param {(a: T, b: T) => number} compareFunction Function to determine sort order
@param {number} startID Starting index for sorting
@param {number} endID Ending index for sorting
@returns {T[]} Sorted array
@example quickSort([1, 3, 2, 4, 5], (a, b) => a - b); // [1, 2, 3, 4, 5]
*/
export const quickSortSimple = <T>(
  array: T[],
  compareFunction: CompareFunction<T> = compareFunctionDefault<T>,
  startID = 0,
  endID: number = array.length - 1,
): T[] => {
  // quickSort itself clamps the other indices outside the array.
  return quickSort(
    array,
    compareFunction,
    startID >= array.length || startID > endID ? 0 : startID,
    endID < 0 ? undefined : endID,
  );
};
