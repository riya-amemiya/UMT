/**
Returns a new array with n elements removed from the specified direction
@param {T[]} array The target array
@param {number} n The number of elements to remove, none if negative
@param {"left" | "right" | "between"} direction The direction to remove elements from (default: "left")
@returns A new array with n elements removed

@example drop([1, 2, 3, 4, 5], 2); // [3, 4, 5]
@example drop([1, 2, 3, 4, 5], 2, "left"); // [3, 4, 5]
@example drop([1, 2, 3, 4, 5], 2, "right"); // [1, 2, 3]
@example drop([1, 2, 3, 4, 5], 1, "between"); // [1, 2, 4, 5]
*/
export const drop = <T>(
  array: T[],
  n = 1,
  direction?: "left" | "right" | "between",
): T[] => {
  const count = Math.max(n, 0);

  // A larger count would turn the slice ends below into negative indexes,
  // which count from the end of the array.
  // Stryker disable next-line EqualityOperator: the slices below are empty for count = array.length, too
  if (count >= array.length) {
    return [];
  }

  switch (direction) {
    case "right": {
      return array.slice(0, array.length - count);
    }
    case "between": {
      const mid = Math.floor(array.length / 2);
      const start = mid - Math.floor(count / 2);
      const end = mid + Math.ceil(count / 2);
      return array.slice(0, start).concat(array.slice(end));
    }
    default: {
      return array.slice(count);
    }
  }
};
