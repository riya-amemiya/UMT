import { dualPivotQuickSort } from "../../../Array/dualPivotQuickSort";

const countComparisons = (keys: number[]) => {
  let count = 0;
  dualPivotQuickSort(keys, (a, b) => {
    count++;
    return a - b;
  });
  return count;
};

describe("dualPivotQuickSort", () => {
  test("should sort an array of numbers in ascending order", () => {
    const array = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3];
    expect(dualPivotQuickSort([...array])).toEqual([
      1, 1, 2, 3, 3, 4, 5, 5, 6, 9,
    ]);
  });

  test("should sort an array of strings lexicographically", () => {
    const array = ["banana", "apple", "orange", "grape"];
    expect(dualPivotQuickSort([...array])).toEqual([
      "apple",
      "banana",
      "grape",
      "orange",
    ]);
  });

  test("should sort in descending order when custom comparison function is provided", () => {
    const array = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3];
    const compareFunction = (a: number, b: number) => b - a;
    expect(dualPivotQuickSort([...array], compareFunction)).toEqual([
      9, 6, 5, 5, 4, 3, 3, 2, 1, 1,
    ]);
  });

  test("should handle empty array", () => {
    expect(dualPivotQuickSort([])).toEqual([]);
  });

  test("should handle array with single element", () => {
    expect(dualPivotQuickSort([1])).toEqual([1]);
  });

  test("should handle array with all identical elements", () => {
    const array = [2, 2, 2, 2, 2];
    expect(dualPivotQuickSort([...array])).toEqual([2, 2, 2, 2, 2]);
  });

  test("should handle already sorted array", () => {
    const array = [1, 2, 3, 4, 5];
    expect(dualPivotQuickSort([...array])).toEqual([1, 2, 3, 4, 5]);
  });

  test("should handle reverse sorted array", () => {
    const array = [5, 4, 3, 2, 1];
    expect(dualPivotQuickSort([...array])).toEqual([1, 2, 3, 4, 5]);
  });

  test("should handle array with negative numbers", () => {
    const array = [-3, 1, -4, 1, 5, -9, 2, 6, 5, 3];
    expect(dualPivotQuickSort([...array])).toEqual([
      -9, -4, -3, 1, 1, 2, 3, 5, 5, 6,
    ]);
  });

  test("should sort only specified range of array", () => {
    const array = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3];
    expect(dualPivotQuickSort([...array], undefined, 2, 6)).toEqual([
      3, 1, 1, 2, 4, 5, 9, 6, 5, 3,
    ]);
  });

  test("should handle large arrays efficiently", () => {
    const size = 1000;
    const array = Array.from({ length: size }, () =>
      Math.floor(Math.random() * size),
    );
    const sorted = dualPivotQuickSort([...array]);
    for (let i = 1; i < sorted.length; i++) {
      expect(sorted[i]).toBeGreaterThanOrEqual(sorted[i - 1]);
    }
  });

  test("should use insertion sort for small arrays when threshold is adjusted", () => {
    const array = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3];
    expect(
      dualPivotQuickSort([...array], undefined, 0, array.length - 1, 5),
    ).toEqual([1, 1, 2, 3, 3, 4, 5, 5, 6, 9]);
  });

  test("should handle adjacent pivots (empty middle partition)", () => {
    // Use a low insertion sort threshold so sortRange recurses into
    // dual-pivot partitioning on small subarrays. An array of identical
    // elements forces the two pivots to be adjacent after partitioning,
    // covering the false branch of `rightPivotIndex - leftPivotIndex > 1`.
    const array = Array.from({ length: 20 }, () => 1);
    expect(
      dualPivotQuickSort([...array], undefined, 0, array.length - 1, 1),
    ).toEqual(array);
  });

  test("should sort array of objects using custom comparison", () => {
    const array = [
      { id: 3, value: "c" },
      { id: 1, value: "a" },
      { id: 2, value: "b" },
    ];
    const compareFunction = (a: { id: number }, b: { id: number }) =>
      a.id - b.id;
    expect(dualPivotQuickSort([...array], compareFunction)).toEqual([
      { id: 1, value: "a" },
      { id: 2, value: "b" },
      { id: 3, value: "c" },
    ]);
  });

  test.each([
    { name: "ascending", key: (i: number) => i, limit: 7700 },
    { name: "descending", key: (i: number) => -i, limit: 8700 },
    { name: "equal", key: () => 1, limit: 3050 },
    { name: "two", key: (i: number) => i % 2, limit: 3550 },
    { name: "two sorted", key: (i: number) => Number(i < 500), limit: 3550 },
    { name: "three", key: (i: number) => (i * i) % 3, limit: 4000 },
    { name: "twenty", key: (i: number) => (i * i) % 20, limit: 6050 },
    {
      name: "mostly equal",
      key: (i: number) => (i < 600 ? 0 : i),
      limit: 4900,
    },
    { name: "hundred", key: (i: number) => (i * 7919) % 100, limit: 8900 },
  ])(
    "should need at most $limit comparisons for 1000 $name values",
    ({ key, limit }) => {
      const keys = Array.from({ length: 1000 }, (_, index) => key(index));
      expect(countComparisons(keys)).toBeLessThanOrEqual(limit);
    },
  );

  test("should sort many elements with one or two distinct values", () => {
    const equal = new Array<number>(20_000).fill(1);
    expect(dualPivotQuickSort(equal)).toEqual(equal);
    const alternating = equal.map((_, index) => index % 2);
    expect(dualPivotQuickSort(alternating)).toEqual(
      equal.map((_, index) => Number(index >= 10_000)),
    );
  });

  test("should partition down to one element when the threshold is 0", () => {
    expect(dualPivotQuickSort([1], undefined, 0, 0, 0)).toEqual([1]);
    const two = { key: 2 };
    const one = { key: 1 };
    expect(
      dualPivotQuickSort([two, one], (a, b) => a.key - b.key, 0, 1, 0),
    ).toEqual([one, two]);
    expect(dualPivotQuickSort([3, 1, 2], undefined, 0, 2, 0)).toEqual([
      1, 2, 3,
    ]);
  });

  test("should return the elements unchanged when the end is NaN", () => {
    expect(dualPivotQuickSort([3, 1, 2], undefined, 0, Number.NaN)).toEqual([
      3, 1, 2,
    ]);
  });

  test("should not modify the original array", () => {
    const array = [3, 1, 2];
    expect(dualPivotQuickSort(array)).toEqual([1, 2, 3]);
    expect(array).toEqual([3, 1, 2]);
  });
});
