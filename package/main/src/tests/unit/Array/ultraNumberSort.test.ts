import { ultraNumberSort } from "@/Array/ultraNumberSort";

const byDirection = (ascending: boolean) => (a: number, b: number) =>
  ascending ? a - b : b - a;

// Every comparison converts both operands to a number
const sortCountingComparisons = (values: number[], ascending: boolean) => {
  let conversions = 0;
  const items = values.map((value) => ({
    valueOf: () => {
      conversions++;
      return value;
    },
  }));
  const result = ultraNumberSort(items as unknown as number[], ascending);
  const comparisons = conversions / 2;
  return { sorted: result.map(Number), comparisons };
};

// slice() creates its result through Symbol.species, so the array that is
// sorted in place can be replaced by one that counts how often it is read
const sortCountingReads = (values: number[], ascending: boolean) => {
  let reads = 0;
  function createCountingArray(length: number) {
    return new Proxy(new Array<number>(length), {
      get: (target, key, receiver) => {
        if (key !== "length") {
          reads++;
        }
        return Reflect.get(target, key, receiver);
      },
    });
  }
  const input = values.slice();
  Object.defineProperty(input, "constructor", {
    value: { [Symbol.species]: createCountingArray },
  });
  const result = ultraNumberSort(input, ascending);
  const readsWhileSorting = reads;
  return { sorted: Array.from(result), reads: readsWhileSorting };
};

describe("ultraNumberSort", () => {
  it("should sort an array of numbers in ascending order by default", () => {
    const arr = [3, 1, 4, 1, 5, 9, 2, 6];
    expect(ultraNumberSort([...arr])).toEqual([1, 1, 2, 3, 4, 5, 6, 9]);
  });

  it("should sort an array of numbers in ascending order when specified", () => {
    const arr = [3, 1, 4, 1, 5, 9, 2, 6];
    expect(ultraNumberSort([...arr], true)).toEqual([1, 1, 2, 3, 4, 5, 6, 9]);
  });

  it("should sort an array of numbers in descending order when specified", () => {
    const arr = [3, 1, 4, 1, 5, 9, 2, 6];
    expect(ultraNumberSort([...arr], false)).toEqual([9, 6, 5, 4, 3, 2, 1, 1]);
  });

  it("should return an empty array when given an empty array", () => {
    expect(ultraNumberSort([])).toEqual([]);
    expect(ultraNumberSort([], false)).toEqual([]);
  });

  it("should return the same array when given an array with one element", () => {
    expect(ultraNumberSort([1])).toEqual([1]);
    expect(ultraNumberSort([1], false)).toEqual([1]);
  });

  it("should sort an array with two elements in ascending order", () => {
    expect(ultraNumberSort([2, 1])).toEqual([1, 2]);
    expect(ultraNumberSort([1, 2])).toEqual([1, 2]);
  });

  it("should sort an array with two elements in descending order", () => {
    expect(ultraNumberSort([2, 1], false)).toEqual([2, 1]);
    expect(ultraNumberSort([1, 2], false)).toEqual([2, 1]);
  });

  it("should sort an array with three elements in ascending order", () => {
    expect(ultraNumberSort([3, 1, 2])).toEqual([1, 2, 3]);
    expect(ultraNumberSort([1, 3, 2])).toEqual([1, 2, 3]);
    expect(ultraNumberSort([2, 1, 3])).toEqual([1, 2, 3]);
  });

  it("should sort an array with three elements in descending order", () => {
    expect(ultraNumberSort([3, 1, 2], false)).toEqual([3, 2, 1]);
    expect(ultraNumberSort([1, 3, 2], false)).toEqual([3, 2, 1]);
    expect(ultraNumberSort([2, 1, 3], false)).toEqual([3, 2, 1]);
  });

  it("should handle arrays with duplicate values", () => {
    const arr = [5, 2, 8, 2, 5, 8, 2];
    expect(ultraNumberSort([...arr])).toEqual([2, 2, 2, 5, 5, 8, 8]);
    expect(ultraNumberSort([...arr], false)).toEqual([8, 8, 5, 5, 2, 2, 2]);
  });

  it("should handle arrays with negative numbers", () => {
    const arr = [-3, 1, -4, 0, 5, -9, 2, -6];
    expect(ultraNumberSort([...arr])).toEqual([-9, -6, -4, -3, 0, 1, 2, 5]);
    expect(ultraNumberSort([...arr], false)).toEqual([
      5, 2, 1, 0, -3, -4, -6, -9,
    ]);
  });

  it("should handle arrays with floating-point numbers", () => {
    const arr = [3.14, 1.0, 4.5, 1.0, 5.9, 9.2, 2.6, 6.0];
    expect(ultraNumberSort([...arr])).toEqual([
      1.0, 1.0, 2.6, 3.14, 4.5, 5.9, 6.0, 9.2,
    ]);
    expect(ultraNumberSort([...arr], false)).toEqual([
      9.2, 6.0, 5.9, 4.5, 3.14, 2.6, 1.0, 1.0,
    ]);
  });

  it("should handle arrays with mixed integers and floating-point numbers", () => {
    const arr = [3, 1.0, 4.5, 1, 5.9, 9, 2.6, 6];
    expect(ultraNumberSort([...arr])).toEqual([1, 1.0, 2.6, 3, 4.5, 5.9, 6, 9]);
    expect(ultraNumberSort([...arr], false)).toEqual([
      9, 6, 5.9, 4.5, 3, 2.6, 1.0, 1,
    ]);
  });

  it("should handle arrays that are already sorted", () => {
    const arr = [1, 2, 3, 4, 5];
    expect(ultraNumberSort([...arr])).toEqual([1, 2, 3, 4, 5]);
    expect(ultraNumberSort([...arr], false)).toEqual([5, 4, 3, 2, 1]);
  });

  it("should handle arrays that are reverse sorted", () => {
    const arr = [5, 4, 3, 2, 1];
    expect(ultraNumberSort([...arr])).toEqual([1, 2, 3, 4, 5]);
    expect(ultraNumberSort([...arr], false)).toEqual([5, 4, 3, 2, 1]);
  });

  it("should handle arrays with NaN values", () => {
    const arr = [3, Number.NaN, 1, 4, Number.NaN, 1, 5, 9, 2, 6];
    const sortedAsc = ultraNumberSort([...arr]);
    expect(sortedAsc.slice(0, -2)).toEqual([1, 1, 2, 3, 4, 5, 6, 9]);
    expect(Number.isNaN(sortedAsc[sortedAsc.length - 2])).toBe(true);
    expect(Number.isNaN(sortedAsc[sortedAsc.length - 1])).toBe(true);

    const sortedDesc = ultraNumberSort([...arr], false);
    expect(sortedDesc.slice(0, -2)).toEqual([9, 6, 5, 4, 3, 2, 1, 1]);
    expect(Number.isNaN(sortedDesc[sortedDesc.length - 2])).toBe(true);
    expect(Number.isNaN(sortedDesc[sortedDesc.length - 1])).toBe(true);
  });

  it("should handle arrays with only NaN values", () => {
    const arr = [Number.NaN, Number.NaN, Number.NaN];
    const sorted = ultraNumberSort([...arr]);
    expect(sorted.every(Number.isNaN)).toBe(true);
    expect(sorted.length).toBe(3);
  });

  it("should handle arrays with Infinity and -Infinity", () => {
    const arr = [
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      0,
      100,
      -100,
    ];
    expect(ultraNumberSort([...arr])).toEqual([
      Number.NEGATIVE_INFINITY,
      -100,
      0,
      100,
      Number.POSITIVE_INFINITY,
    ]);
    expect(ultraNumberSort([...arr], false)).toEqual([
      Number.POSITIVE_INFINITY,
      100,
      0,
      -100,
      Number.NEGATIVE_INFINITY,
    ]);
  });

  it("should use counting sort for small integer ranges (ascending)", () => {
    const arr = Array.from(
      { length: 50 },
      (_) => Math.floor(Math.random() * 10) + 1,
    );
    const sortedArr = [...arr].sort((a, b) => a - b);
    expect(ultraNumberSort([...arr])).toEqual(sortedArr);
  });

  it("should use counting sort for small integer ranges (descending)", () => {
    const arr = Array.from(
      { length: 50 },
      (_) => Math.floor(Math.random() * 10) + 1,
    );
    const sortedArr = [...arr].sort((a, b) => b - a);
    expect(ultraNumberSort([...arr], false)).toEqual(sortedArr);
  });

  it("should use radix sort for larger integer arrays (ascending)", () => {
    const arr = Array.from(
      { length: 200 },
      (_) => Math.floor(Math.random() * 1000) - 500,
    );
    const sortedArr = [...arr].sort((a, b) => a - b);
    expect(ultraNumberSort([...arr])).toEqual(sortedArr);
  });

  it("should use radix sort for larger integer arrays (descending)", () => {
    const arr = Array.from(
      { length: 200 },
      (_) => Math.floor(Math.random() * 1000) - 500,
    );
    const sortedArr = [...arr].sort((a, b) => b - a);
    expect(ultraNumberSort([...arr], false)).toEqual(sortedArr);
  });

  it("should correctly sort a large array of random numbers (ascending)", () => {
    const arr = Array.from(
      { length: 1000 },
      (_) => Math.random() * 2000 - 1000,
    );
    const sortedArr = [...arr].sort((a, b) => a - b);
    expect(ultraNumberSort([...arr])).toEqual(sortedArr);
  });

  it("should correctly sort a large array of random numbers (descending)", () => {
    const arr = Array.from({ length: 1000 }, () => Math.random() * 2000 - 1000);
    const sortedArr = [...arr].sort((a, b) => b - a);
    expect(ultraNumberSort([...arr], false)).toEqual(sortedArr);
  });

  it("should handle arrays with all same elements", () => {
    const arr = [7, 7, 7, 7, 7];
    expect(ultraNumberSort([...arr])).toEqual([7, 7, 7, 7, 7]);
    expect(ultraNumberSort([...arr], false)).toEqual([7, 7, 7, 7, 7]);
  });

  it("should handle radixSort with only positive numbers", () => {
    const arr = Array.from(
      { length: 150 },
      () => Math.floor(Math.random() * 500) + 1,
    );
    const sortedArr = [...arr].sort((a, b) => a - b);
    expect(ultraNumberSort([...arr])).toEqual(sortedArr);
  });

  it("should handle radixSort with only negative numbers", () => {
    const arr = Array.from(
      { length: 150 },
      () => Math.floor(Math.random() * -500) - 1,
    );
    const sortedArr = [...arr].sort((a, b) => a - b);
    expect(ultraNumberSort([...arr])).toEqual(sortedArr);
  });

  it("should handle radixSort with only zeros and length > 100", () => {
    const arr = new Array(101).fill(0);
    expect(ultraNumberSort([...arr])).toEqual(arr);
    expect(ultraNumberSort([...arr], false)).toEqual(arr);
  });

  it("should handle radixSortPositive with single element array via ultraNumberSort", () => {
    const arrWithOnePositive = new Array(101).fill(0).concat([5]);
    expect(ultraNumberSort([...arrWithOnePositive])).toEqual(
      new Array(101).fill(0).concat([5]),
    );
    const arrWithOneNegative = new Array(101).fill(0).concat([-5]);
    expect(ultraNumberSort([...arrWithOneNegative])).toEqual(
      [-5].concat(new Array(101).fill(0)),
    );
  });

  it("should correctly sort all permutations of 3 elements ascending", () => {
    const permutations = [
      [1, 2, 3],
      [1, 3, 2],
      [2, 1, 3],
      [2, 3, 1],
      [3, 1, 2],
      [3, 2, 1],
    ];
    const expected = [1, 2, 3];
    for (const p of permutations) {
      expect(ultraNumberSort([...p], true)).toEqual(expected);
    }
  });

  it("should correctly sort all permutations of 3 elements descending", () => {
    const permutations = [
      [1, 2, 3],
      [1, 3, 2],
      [2, 1, 3],
      [2, 3, 1],
      [3, 1, 2],
      [3, 2, 1],
    ];
    const expected = [3, 2, 1];
    for (const p of permutations) {
      expect(ultraNumberSort([...p], false)).toEqual(expected);
    }
  });

  it("should cover radixSort branches with mixed positive, negative, and zeros", () => {
    const arr1 = Array.from(
      { length: 60 },
      () => Math.floor(Math.random() * 100) + 1,
    ).concat(
      Array.from({ length: 60 }, () => Math.floor(Math.random() * -100) - 1),
    );
    const sortedArr1Asc = [...arr1].sort((a, b) => a - b);
    const sortedArr1Desc = [...arr1].sort((a, b) => b - a);
    expect(ultraNumberSort([...arr1])).toEqual(sortedArr1Asc);
    expect(ultraNumberSort([...arr1], false)).toEqual(sortedArr1Desc);

    const arr2 = Array.from(
      { length: 60 },
      () => Math.floor(Math.random() * 100) + 1,
    ).concat(new Array(60).fill(0));
    const sortedArr2Asc = [...arr2].sort((a, b) => a - b);
    const sortedArr2Desc = [...arr2].sort((a, b) => b - a);
    expect(ultraNumberSort([...arr2])).toEqual(sortedArr2Asc);
    expect(ultraNumberSort([...arr2], false)).toEqual(sortedArr2Desc);

    const arr3 = Array.from(
      { length: 60 },
      () => Math.floor(Math.random() * -100) - 1,
    ).concat(new Array(60).fill(0));
    const sortedArr3Asc = [...arr3].sort((a, b) => a - b);
    const sortedArr3Desc = [...arr3].sort((a, b) => b - a);
    expect(ultraNumberSort([...arr3])).toEqual(sortedArr3Asc);
    expect(ultraNumberSort([...arr3], false)).toEqual(sortedArr3Desc);
  });

  it("should cover specific radixSort and radixSortPositive branches for 100% coverage", () => {
    const makeArr = (len: number, valFn: (i: number) => number) =>
      Array.from({ length: len }, (_, i) => valFn(i));

    const arrWithZerosAndLargeRangeForRadix = [
      0,
      1_000_000,
      ...makeArr(99, () => 0),
    ];
    const sortedArrWithZerosAndLargeRangeForRadixAsc = [
      ...arrWithZerosAndLargeRangeForRadix,
    ].sort((a, b) => a - b);
    expect(ultraNumberSort([...arrWithZerosAndLargeRangeForRadix])).toEqual(
      sortedArrWithZerosAndLargeRangeForRadixAsc,
    );
    const sortedArrWithZerosAndLargeRangeForRadixDesc = [
      ...arrWithZerosAndLargeRangeForRadix,
    ].sort((a, b) => b - a);
    expect(
      ultraNumberSort([...arrWithZerosAndLargeRangeForRadix], false),
    ).toEqual(sortedArrWithZerosAndLargeRangeForRadixDesc);

    const arrPositiveOneZeroMany = [500_000, ...makeArr(100, () => 0)];
    const sortedArrPositiveOneZeroManyAsc = [...arrPositiveOneZeroMany].sort(
      (a, b) => a - b,
    );
    expect(ultraNumberSort([...arrPositiveOneZeroMany])).toEqual(
      sortedArrPositiveOneZeroManyAsc,
    );
    const sortedArrPositiveOneZeroManyDesc = [...arrPositiveOneZeroMany].sort(
      (a, b) => b - a,
    );
    expect(ultraNumberSort([...arrPositiveOneZeroMany], false)).toEqual(
      sortedArrPositiveOneZeroManyDesc,
    );

    const arrNegativeOneZeroMany = [-500_000, ...makeArr(100, () => 0)];
    const sortedArrNegativeOneZeroManyAsc = [...arrNegativeOneZeroMany].sort(
      (a, b) => a - b,
    );
    expect(ultraNumberSort([...arrNegativeOneZeroMany])).toEqual(
      sortedArrNegativeOneZeroManyAsc,
    );
    const sortedArrNegativeOneZeroManyDesc = [...arrNegativeOneZeroMany].sort(
      (a, b) => b - a,
    );
    expect(ultraNumberSort([...arrNegativeOneZeroMany], false)).toEqual(
      sortedArrNegativeOneZeroManyDesc,
    );

    const arrNoZerosTriggerRadix = [
      ...makeArr(51, (i) => 200_000 + i),
      ...makeArr(50, (i) => -(200_000 + i)),
    ];
    const sortedArrNoZerosTriggerRadixAsc = [...arrNoZerosTriggerRadix].sort(
      (a, b) => a - b,
    );
    expect(ultraNumberSort([...arrNoZerosTriggerRadix])).toEqual(
      sortedArrNoZerosTriggerRadixAsc,
    );
    const sortedArrNoZerosTriggerRadixDesc = [...arrNoZerosTriggerRadix].sort(
      (a, b) => b - a,
    );
    expect(ultraNumberSort([...arrNoZerosTriggerRadix], false)).toEqual(
      sortedArrNoZerosTriggerRadixDesc,
    );

    const arrOnlyPositiveTriggerRadix = makeArr(101, (i) => 200_000 + i);
    const sortedArrOnlyPositiveTriggerRadixAsc = [
      ...arrOnlyPositiveTriggerRadix,
    ].sort((a, b) => a - b);
    expect(ultraNumberSort([...arrOnlyPositiveTriggerRadix])).toEqual(
      sortedArrOnlyPositiveTriggerRadixAsc,
    );

    const arrOnlyNegativeTriggerRadix = makeArr(101, (i) => -(200_000 + i));
    const sortedArrOnlyNegativeTriggerRadixAsc = [
      ...arrOnlyNegativeTriggerRadix,
    ].sort((a, b) => a - b);
    expect(ultraNumberSort([...arrOnlyNegativeTriggerRadix])).toEqual(
      sortedArrOnlyNegativeTriggerRadixAsc,
    );

    const arrPositiveEmptyTriggerRadix = [...makeArr(101, () => -200_000)];
    const sortedArrPositiveEmptyTriggerRadixAsc = [
      ...arrPositiveEmptyTriggerRadix,
    ].sort((a, b) => a - b);
    expect(ultraNumberSort([...arrPositiveEmptyTriggerRadix])).toEqual(
      sortedArrPositiveEmptyTriggerRadixAsc,
    );

    const arrNegativeEmptyTriggerRadix = [...makeArr(101, () => 200_000)];
    const sortedArrNegativeEmptyTriggerRadixAsc = [
      ...arrNegativeEmptyTriggerRadix,
    ].sort((a, b) => a - b);
    expect(ultraNumberSort([...arrNegativeEmptyTriggerRadix])).toEqual(
      sortedArrNegativeEmptyTriggerRadixAsc,
    );
  });

  it("should sort array with twenty floating point numbers", () => {
    const arr = [
      3.14, 2.71, 1.41, 1.73, 2.23, 3.16, 2.65, 1.61, 2.44, 3.32, 1.19, 2.82,
      3.05, 1.91, 2.12, 3.46, 1.38, 2.98, 3.24, 1.68,
    ];
    const sortedAsc = [...arr].sort((a, b) => a - b);
    const sortedDesc = [...arr].sort((a, b) => b - a);
    expect(ultraNumberSort([...arr])).toEqual(sortedAsc);
    expect(ultraNumberSort([...arr], false)).toEqual(sortedDesc);
  });

  it("should handle NaN in large arrays (>128 elements)", () => {
    const arr = Array.from({ length: 200 }, (_, i) => i);
    arr[50] = Number.NaN;
    arr[150] = Number.NaN;
    const sorted = ultraNumberSort([...arr]);
    // NaN values should be at the end
    expect(Number.isNaN(sorted[sorted.length - 1])).toBe(true);
    expect(Number.isNaN(sorted[sorted.length - 2])).toBe(true);
    // Non-NaN values should be sorted
    const nonNaN = sorted.slice(0, -2);
    const expected = Array.from({ length: 200 }, (_, i) => i)
      .filter((_, i) => i !== 50 && i !== 150)
      .sort((a, b) => a - b);
    expect(nonNaN).toEqual(expected);
  });

  it("should use counting sort for large arrays with small integer range (ascending)", () => {
    // length > 128, allIntegers, range < length*2 and < 1_000_000
    const arr = Array.from({ length: 200 }, (_, i) => i % 10);
    const sortedArr = [...arr].sort((a, b) => a - b);
    expect(ultraNumberSort([...arr])).toEqual(sortedArr);
  });

  it("should use counting sort for large arrays with small integer range (descending)", () => {
    const arr = Array.from({ length: 200 }, (_, i) => i % 10);
    const sortedArr = [...arr].sort((a, b) => b - a);
    expect(ultraNumberSort([...arr], false)).toEqual(sortedArr);
  });

  it("should handle radixSort descending with zeros present (>128 elements)", () => {
    // Trigger radix sort: length > 128, allIntegers, range >= length*2
    const positives = Array.from({ length: 55 }, (_, i) => 200_000 + i);
    const negatives = Array.from({ length: 55 }, (_, i) => -(200_000 + i));
    const zeros = new Array(30).fill(0);
    const arr = [...positives, ...negatives, ...zeros]; // length 140
    const sortedDesc = [...arr].sort((a, b) => b - a);
    expect(ultraNumberSort([...arr], false)).toEqual(sortedDesc);
  });

  it("should handle radixSortPositive early return with single positive element (>128 elements)", () => {
    // positive has length 1 → radixSortPositive returns early
    const arr = new Array(129).fill(0).concat([200_000]);
    const sortedAsc = [...arr].sort((a, b) => a - b);
    const sortedDesc = [...arr].sort((a, b) => b - a);
    expect(ultraNumberSort([...arr])).toEqual(sortedAsc);
    expect(ultraNumberSort([...arr], false)).toEqual(sortedDesc);
  });

  it("should handle radixSortPositive early return with single negative element (>128 elements)", () => {
    // negative has length 1 → radixSortPositive returns early
    const arr = new Array(129).fill(0).concat([-200_000]);
    const sortedAsc = [...arr].sort((a, b) => a - b);
    const sortedDesc = [...arr].sort((a, b) => b - a);
    expect(ultraNumberSort([...arr])).toEqual(sortedAsc);
    expect(ultraNumberSort([...arr], false)).toEqual(sortedDesc);
  });

  it("should sort large float arrays via float64 radix sort (ascending)", () => {
    const arr = Array.from({ length: 5000 }, () => Math.random() * 2000 - 1000);
    const sorted = [...arr].sort((a, b) => a - b);
    expect(ultraNumberSort([...arr])).toEqual(sorted);
  });

  it("should sort large float arrays via float64 radix sort (descending)", () => {
    const arr = Array.from({ length: 5000 }, () => Math.random() * 2000 - 1000);
    const sorted = [...arr].sort((a, b) => b - a);
    expect(ultraNumberSort([...arr], false)).toEqual(sorted);
  });

  it("should sort large arrays with Infinity values via float64 radix sort", () => {
    const arr = Array.from({ length: 5000 }, (_, i) =>
      i === 0
        ? Number.POSITIVE_INFINITY
        : i === 1
          ? Number.NEGATIVE_INFINITY
          : Math.random() * 100,
    );
    const sorted = [...arr].sort((a, b) => a - b);
    expect(ultraNumberSort([...arr])).toEqual(sorted);
  });

  it("should handle NaN in arrays >= 4096 elements", () => {
    const arr = Array.from({ length: 5000 }, (_, i) => i);
    arr[100] = Number.NaN;
    arr[3000] = Number.NaN;
    const sorted = ultraNumberSort([...arr]);
    expect(Number.isNaN(sorted[sorted.length - 1])).toBe(true);
    expect(Number.isNaN(sorted[sorted.length - 2])).toBe(true);
    const nonNaN = sorted.slice(0, -2);
    const expected = Array.from({ length: 5000 }, (_, i) => i)
      .filter((_, i) => i !== 100 && i !== 3000)
      .sort((a, b) => a - b);
    expect(nonNaN).toEqual(expected);
  });

  it("should sort large integer arrays via float64 radix sort (ascending)", () => {
    const arr = Array.from(
      { length: 5000 },
      () => Math.floor(Math.random() * 1_000_000) - 500_000,
    );
    const sorted = [...arr].sort((a, b) => a - b);
    expect(ultraNumberSort([...arr])).toEqual(sorted);
  });

  it("should sort large integer arrays via float64 radix sort (descending)", () => {
    const arr = Array.from(
      { length: 5000 },
      () => Math.floor(Math.random() * 1_000_000) - 500_000,
    );
    const sorted = [...arr].sort((a, b) => b - a);
    expect(ultraNumberSort([...arr], false)).toEqual(sorted);
  });

  it("should handle NaN mixed with negative numbers in arrays >= 4096 elements", () => {
    const arr = Array.from({ length: 5000 }, (_, i) => i - 2500);
    arr[200] = Number.NaN;
    arr[4000] = Number.NaN;
    const sorted = ultraNumberSort([...arr]);
    expect(Number.isNaN(sorted[sorted.length - 1])).toBe(true);
    expect(Number.isNaN(sorted[sorted.length - 2])).toBe(true);
    const nonNaN = sorted.slice(0, -2);
    const expected = Array.from({ length: 5000 }, (_, i) => i - 2500)
      .filter((_, i) => i !== 200 && i !== 4000)
      .sort((a, b) => a - b);
    expect(nonNaN).toEqual(expected);
  });

  it("should handle all-NaN array >= 4096 elements", () => {
    const arr = new Array(4096).fill(Number.NaN);
    const sorted = ultraNumberSort([...arr]);
    expect(sorted.length).toBe(4096);
    for (const v of sorted) {
      expect(Number.isNaN(v)).toBe(true);
    }
  });

  it("should return a new array for every length", () => {
    for (const length of [0, 1, 2, 3, 4, 200]) {
      const arr = Array.from({ length }, (_, i) => i);
      const sorted = ultraNumberSort(arr);
      expect(sorted).not.toBe(arr);
      expect(sorted).toEqual(arr);
    }
  });

  it("should add no properties to the result", () => {
    for (const ascending of [true, false]) {
      for (const length of [2, 3, 4, 20, 200, 5000]) {
        const arr = Array.from({ length }, (_, i) => (i * 7) % length);
        const sorted = ultraNumberSort(arr, ascending);
        expect(Object.keys(sorted)).toEqual(Object.keys(arr));
      }
    }
  });

  it("should compare every pair at most once for four numbers", () => {
    for (const [values, ascending] of [
      [[4, 3, 2, 1], true],
      [[1, 2, 3, 4], false],
    ] as const) {
      const { sorted, comparisons } = sortCountingComparisons(
        [...values],
        ascending,
      );
      expect(sorted).toEqual(values.toReversed());
      expect(comparisons).toBe(6);
    }
  });

  it("should need few comparisons for ordered and for equal numbers", () => {
    const increasing = Array.from({ length: 128 }, (_, i) => i);
    const equal = increasing.map(() => 7);
    // An insertion sort alone needs up to 8128 and 136 comparisons
    for (const [length, limit] of [
      [128, 1000],
      [17, 80],
    ]) {
      for (const ascending of [true, false]) {
        for (const values of [
          increasing.slice(0, length),
          increasing.slice(0, length).toReversed(),
          equal.slice(0, length),
        ]) {
          const { sorted, comparisons } = sortCountingComparisons(
            values,
            ascending,
          );
          expect(sorted).toEqual(values.toSorted(byDirection(ascending)));
          expect(comparisons).toBeLessThan(limit);
        }
      }
    }
  });

  it("should compare equal numbers only with their neighbor", () => {
    const values = new Array(16).fill(7);
    for (const ascending of [true, false]) {
      expect(sortCountingComparisons(values, ascending)).toEqual({
        sorted: values,
        comparisons: 15,
      });
    }
  });

  it("should read dense integers and long arrays only a few times", () => {
    for (const ascending of [true, false]) {
      // The largest range that counts as dense is twice the length. No zero is
      // included, because a search for one would stop there.
      for (const length of [200, 5000]) {
        const arr = Array.from({ length }, (_, i) => ((i * 7) % length) + 1);
        arr[1] = length * 2;
        const { sorted, reads } = sortCountingReads(arr, ascending);
        expect(sorted).toEqual(arr.toSorted(byDirection(ascending)));
        expect(reads).toBeLessThan(length * 3);
      }
      const fractions = Array.from(
        { length: 5000 },
        (_, i) => ((i * 7) % 5000) + 0.5,
      );
      const { sorted, reads } = sortCountingReads(fractions, ascending);
      expect(sorted).toEqual(fractions.toSorted(byDirection(ascending)));
      expect(reads).toBeLessThan(fractions.length * 3);
    }
  });

  it("should sort when integers are too far apart to be counted", () => {
    // One number is a fraction, or makes the range exceed the memory
    const integers = Array.from({ length: 200 }, (_, i) => (i * 7) % 200);
    for (const ascending of [true, false]) {
      for (const first of [
        0.5,
        -0.5,
        2 ** 53,
        -(2 ** 53),
        Number.POSITIVE_INFINITY,
      ]) {
        const arr = [first, ...integers];
        expect(ultraNumberSort(arr, ascending)).toEqual(
          arr.toSorted(byDirection(ascending)),
        );
        const last = [...integers, first];
        expect(ultraNumberSort(last, ascending)).toEqual(
          last.toSorted(byDirection(ascending)),
        );
      }
    }
  });

  it("should put -0 before 0, and behind it in descending order", () => {
    const { NaN: nan, POSITIVE_INFINITY: infinity } = Number;
    for (const values of [
      [-0],
      [0, -0],
      [-0, 0],
      [-0, 0, -0],
      [0, -0, 1],
      [-1, 0, -0],
      [0, nan, -0],
      [0, -0, 0, -0, 2, -2, 0.5],
      [infinity, 0, nan, -0, 0, -infinity, -0, -0, 3],
    ]) {
      const numbers = Float64Array.from(
        values.filter((value) => !Number.isNaN(value)),
      ).sort();
      const nans = values.filter((value) => Number.isNaN(value));
      expect(ultraNumberSort(values)).toEqual([...numbers, ...nans]);
      expect(ultraNumberSort(values, false)).toEqual([
        ...numbers.toReversed(),
        ...nans,
      ]);
    }
  });

  it("should keep every -0 in long arrays", () => {
    // Dense integers are counted, the other arrays are compared or, from 4096
    // numbers on, ordered by their bytes
    for (const length of [20, 200, 5000]) {
      for (const [low, high] of [
        [-3, 2],
        [0, 2],
        [-2, 0],
        [0, 0],
        [-(2 ** 40), 2 ** 40],
        [-0.5, 0.5],
      ]) {
        const arr = Array.from(
          { length },
          (_, i) => [0, -0, low, -0, high][(i * 7) % 5],
        );
        const sorted = Float64Array.from(arr).sort();
        expect(ultraNumberSort(arr)).toEqual([...sorted]);
        expect(ultraNumberSort(arr, false)).toEqual([...sorted.toReversed()]);
      }
    }
  });

  it("should sort a long array of infinities only", () => {
    const arr = new Array(200).fill(Number.POSITIVE_INFINITY);
    expect(ultraNumberSort(arr)).toEqual(arr);
    expect(ultraNumberSort(arr, false)).toEqual(arr);
  });

  it("should sort dense integers that start far from zero", () => {
    for (const ascending of [true, false]) {
      for (const offset of [-1000, 1000, 2 ** 53, -(2 ** 53) - 400]) {
        const arr = Array.from(
          { length: 200 },
          (_, i) => offset + 2 * ((i * 7) % 150),
        );
        expect(ultraNumberSort(arr, ascending)).toEqual(
          arr.toSorted(byDirection(ascending)),
        );
      }
    }
  });

  it("should keep NaN last in long arrays in both directions", () => {
    for (const ascending of [true, false]) {
      for (const length of [200, 4200]) {
        const numbers = Array.from(
          { length },
          (_, i) => ((i * 7) % 501) - 250.5,
        );
        const arr = [Number.NaN, ...numbers, Number.NaN];
        arr[7] = Number.NaN;
        const expected = arr
          .filter((value) => !Number.isNaN(value))
          .sort(byDirection(ascending));
        expect(ultraNumberSort(arr, ascending)).toEqual([
          ...expected,
          Number.NaN,
          Number.NaN,
          Number.NaN,
        ]);
      }
    }
  });

  it("should order long arrays by every byte of the 64-bit pattern", () => {
    // Each round varies one byte only, so the other passes cannot hide it
    const length = 4096;
    for (let byte = 0; byte < 8; byte++) {
      const view = new DataView(new ArrayBuffer(8));
      const arr = Array.from({ length }, (_, i) => {
        view.setFloat64(0, i % 2 === 0 ? 1.1 : -1.1, true);
        // 0x7f in the highest byte would produce NaN
        view.setUint8(byte, ((i >> 1) * 37) % (byte === 7 ? 127 : 256));
        return view.getFloat64(0, true);
      });
      for (const ascending of [true, false]) {
        expect(ultraNumberSort(arr, ascending)).toEqual(
          arr.toSorted(byDirection(ascending)),
        );
      }
    }
  });

  it("should order long arrays whose two lowest bytes are all small", () => {
    const arr = Array.from({ length: 4096 }, (_, i) => {
      const lowBytes = (i % 100) + 256 * (((i * 37) % 100) + 1);
      return 1 + lowBytes * Number.EPSILON;
    });
    for (const ascending of [true, false]) {
      expect(ultraNumberSort(arr, ascending)).toEqual(
        arr.toSorted(byDirection(ascending)),
      );
    }
  });
});
