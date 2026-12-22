import { mergeSort } from "@/Array/mergeSort";

describe("mergeSort", () => {
  it("should return an empty array when given an empty array", () => {
    expect(mergeSort([])).toEqual([]);
  });

  it("should return the same array when it's already sorted", () => {
    expect(mergeSort([1, 2, 3])).toEqual([1, 2, 3]);
  });

  it("should correctly sort a reverse-sorted array", () => {
    expect(mergeSort([3, 2, 1])).toEqual([1, 2, 3]);
  });

  it("should correctly sort a randomly ordered array", () => {
    expect(mergeSort([2, 3, 1])).toEqual([1, 2, 3]);
  });

  it("should correctly sort an array with duplicate elements", () => {
    expect(mergeSort([2, 3, 3, 1, 2])).toEqual([1, 2, 2, 3, 3]);
  });

  it("should handle a single-element array", () => {
    expect(mergeSort([1])).toEqual([1]);
  });

  it("should correctly sort an array with negative numbers", () => {
    expect(mergeSort([3, -1, 4, -5, 2, -3])).toEqual([-5, -3, -1, 2, 3, 4]);
  });

  it("should sort strings alphabetically", () => {
    expect(mergeSort(["banana", "apple", "cherry"])).toEqual([
      "apple",
      "banana",
      "cherry",
    ]);
  });

  it("should sort using custom comparison function", () => {
    // Sort in descending order
    const descendingCompare = (a: number, b: number) => b - a;
    expect(mergeSort([1, 3, 2], descendingCompare)).toEqual([3, 2, 1]);

    // Sort strings by length
    const lengthCompare = (a: string, b: string) => a.length - b.length;
    expect(mergeSort(["aaa", "a", "aa"], lengthCompare)).toEqual([
      "a",
      "aa",
      "aaa",
    ]);
  });

  it("should handle arrays with mixed types when using appropriate compare function", () => {
    const array = ["10", "2", "1"];
    const numericCompare = (a: string, b: string) => Number(a) - Number(b);
    expect(mergeSort(array, numericCompare)).toEqual(["1", "2", "10"]);
  });

  it("should keep the order of equal elements", () => {
    const items = [
      { key: 1, id: 0 },
      { key: 0, id: 1 },
      { key: 1, id: 2 },
      { key: 0, id: 3 },
    ];
    expect(
      mergeSort(items, (a, b) => a.key - b.key).map((item) => item.id),
    ).toEqual([1, 3, 0, 2]);
  });

  it("should not modify the original array", () => {
    const array = [2, 3, 1];
    expect(mergeSort(array)).toEqual([1, 2, 3]);
    expect(array).toEqual([2, 3, 1]);
  });

  it("should return a new array for short arrays, too", () => {
    for (const array of [[], [1], [1, 2]]) {
      expect(mergeSort(array)).toEqual(array);
      expect(mergeSort(array)).not.toBe(array);
    }
  });

  it("should turn holes into undefined", () => {
    const array = new Array<number>(3);
    array[0] = 2;
    array[1] = 1;
    expect(mergeSort(array)).toStrictEqual([1, 2, undefined]);
  });
});
