import { compareFunctionDefault } from "./compareFunctionDefault";
import { applyInsertionSortIfNeeded } from "./sortingHelpers/applyInsertionSortIfNeeded";
import { validateRange } from "./sortingHelpers/rangeValidator";

import type { CompareFunction } from "$/array/compareFunction";

interface PartitionResult {
  leftPivotIndex: number;
  rightPivotIndex: number;
  hasManyTies: boolean;
}

/**
Get the median of three elements in the array
@param array - The input array
@param a - Index of the first element
@param b - Index of the second element
@param c - Index of the third element
@param compareFunction - Comparison function
@returns Index of the median element
*/
const medianOfThree = <T>(
  array: T[],
  a: number,
  b: number,
  c: number,
  compareFunction: CompareFunction<T>,
): number => {
  // Return the index of the median value
  const values = [
    { index: a, value: array[a] },
    { index: b, value: array[b] },
    { index: c, value: array[c] },
  ];

  // Sort and return the middle element's index
  values.sort((x, y) => compareFunction(x.value, y.value));
  return values[1].index;
};

/**
Select dual pivots and partition the array into three parts
@param array - Array to be partitioned
@param low - Starting index
@param high - Ending index
@param compareFunction - Comparison function
@returns Object containing left and right pivot indices and whether at least a
quarter of the elements between them was seen to equal a pivot
*/
const partition = <T>(
  array: T[],
  low: number,
  high: number,
  compareFunction: CompareFunction<T>,
): PartitionResult => {
  // Select pivot candidates
  const length = high - low;
  const gap = Math.max(1, Math.floor(length / 3));

  // Find optimal pivot positions
  const leftPivotIndex = medianOfThree(
    array,
    low,
    low + gap,
    Math.min(low + 2 * gap, high),
    compareFunction,
  );

  const rightPivotIndex = medianOfThree(
    array,
    Math.max(low, high - 2 * gap),
    high - gap,
    high,
    compareFunction,
  );

  // Move pivots to ends
  const lowValue = array[low];
  array[low] = array[leftPivotIndex];
  array[leftPivotIndex] = lowValue;
  const highValue = array[high];
  array[high] = array[rightPivotIndex];
  array[rightPivotIndex] = highValue;

  // Swap pivots if needed
  // Stryker disable next-line EqualityOperator: equal pivots can be swapped
  if (compareFunction(array[low], array[high]) > 0) {
    const largerPivot = array[low];
    array[low] = array[high];
    array[high] = largerPivot;
  }

  // Initialize partition boundaries
  let left = low + 1;
  let right = high - 1;
  let current = left;
  let tieCount = 0;

  // Partition into three parts
  while (current <= right) {
    const leftOrder = compareFunction(array[current], array[low]);
    if (leftOrder < 0) {
      // Handle elements smaller than left pivot
      const currentValue = array[current];
      array[current] = array[left];
      array[left] = currentValue;
      left++;
    } else {
      const rightOrder = compareFunction(array[current], array[high]);
      if (rightOrder > 0) {
        // Handle elements larger than right pivot
        // Find suitable position from right
        while (
          current < right &&
          compareFunction(array[right], array[high]) > 0
        ) {
          right--;
        }
        const currentValue = array[current];
        array[current] = array[right];
        array[right] = currentValue;
        right--;
        // Check if swapped element is smaller than left pivot
        if (compareFunction(array[current], array[low]) < 0) {
          const swappedValue = array[current];
          array[current] = array[left];
          array[left] = swappedValue;
          left++;
        }
      } else if (leftOrder === 0 || rightOrder === 0) {
        tieCount++;
      }
    }
    current++;
  }

  // Move pivots to their final positions
  left--;
  right++;
  const leftPivotValue = array[low];
  array[low] = array[left];
  array[left] = leftPivotValue;
  const rightPivotValue = array[high];
  array[high] = array[right];
  array[right] = rightPivotValue;

  return {
    leftPivotIndex: left,
    rightPivotIndex: right,
    // Stryker disable next-line EqualityOperator: exactly a quarter can be handled either way
    hasManyTies: tieCount * 4 >= right - left,
  };
};

/**
Move the elements that equal a pivot next to it, so that only the elements
strictly between the pivots are left to sort
@param array - Partitioned array
@param leftPivotIndex - Index of the left pivot
@param rightPivotIndex - Index of the right pivot
@param compareFunction - Comparison function
@returns Start and end index of the remaining elements
*/
const moveTiesToPivots = <T>(
  array: T[],
  leftPivotIndex: number,
  rightPivotIndex: number,
  compareFunction: CompareFunction<T>,
): [number, number] => {
  let start = leftPivotIndex + 1;
  let end = rightPivotIndex - 1;
  let current = start;
  // Stryker disable next-line EqualityOperator: a tie that is left over is sorted with the rest
  while (current <= end) {
    const value = array[current];
    if (compareFunction(value, array[leftPivotIndex]) === 0) {
      array[current] = array[start];
      array[start] = value;
      start++;
      current++;
    } else if (compareFunction(value, array[rightPivotIndex]) === 0) {
      array[current] = array[end];
      array[end] = value;
      end--;
    } else {
      current++;
    }
  }
  return [start, end];
};

/**
Internal implementation of dual-pivot quicksort
@param array - Array to be sorted
@param start - Starting index
@param end - Ending index
@param compareFunction - Comparison function
@param insertionSortThreshold - Threshold for switching to insertion sort
*/
const sortRange = <T>(
  array: T[],
  start: number,
  end: number,
  compareFunction: CompareFunction<T>,
  insertionSortThreshold: number,
): void => {
  // A threshold below 1 leaves empty and single-element ranges to this check;
  // partition needs two elements.
  if (
    start >= end ||
    applyInsertionSortIfNeeded(
      array,
      start,
      end,
      compareFunction,
      insertionSortThreshold,
    )
  ) {
    return;
  }

  // Get partition indices
  const { leftPivotIndex, rightPivotIndex, hasManyTies } = partition(
    array,
    start,
    end,
    compareFunction,
  );

  // Sort left partition
  sortRange(
    array,
    start,
    leftPivotIndex - 1,
    compareFunction,
    insertionSortThreshold,
  );

  // Sort middle partition
  // Without the ties, few distinct values cannot make it recurse n / 2 deep
  const [middleStart, middleEnd] = hasManyTies
    ? moveTiesToPivots(array, leftPivotIndex, rightPivotIndex, compareFunction)
    : [leftPivotIndex + 1, rightPivotIndex - 1];
  sortRange(
    array,
    middleStart,
    middleEnd,
    compareFunction,
    insertionSortThreshold,
  );

  // Sort right partition
  sortRange(
    array,
    rightPivotIndex + 1,
    end,
    compareFunction,
    insertionSortThreshold,
  );
};

/**
Sort array using dual-pivot quicksort algorithm
More efficient than traditional quicksort for arrays with many duplicate values
@param array - Array to be sorted
@param compareFunction - Optional comparison function
@param startIndex - Optional starting index (default: 0)
@param endIndex - Optional ending index (default: array.length - 1)
@param insertionSortThreshold - Optional threshold for insertion sort (default: 10)
@returns Sorted array
@example
dualPivotQuickSort([3, 1, 4, 1, 5, 9, 2, 6, 5, 3]); // [1, 1, 2, 3, 3, 4, 5, 5, 6, 9]
dualPivotQuickSort(['banana', 'apple', 'orange']); // ['apple', 'banana', 'orange']
*/
export const dualPivotQuickSort = <T>(
  array: T[],
  compareFunction: CompareFunction<T> = compareFunctionDefault<T>,
  startIndex = 0,
  // Stryker disable next-line ArithmeticOperator: validateRange clamps the end
  endIndex = array.length - 1,
  insertionSortThreshold = 10,
): T[] => {
  const result = array.slice();
  const {
    startIndex: validStartIndex,
    endIndex: validEndIndex,
    shouldSort,
  } = validateRange(result, startIndex, endIndex);

  if (shouldSort) {
    sortRange(
      result,
      validStartIndex,
      validEndIndex,
      compareFunction,
      insertionSortThreshold,
    );
  }
  return result;
};
