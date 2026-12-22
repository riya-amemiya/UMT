import { shuffle2DArray } from "@/Array/shuffle2DArray";

describe("shuffle2DArray function", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should handle single-element 2D array", () => {
    const array = [[1]];
    const shuffledArray = shuffle2DArray(array);
    expect(shuffledArray).toEqual(array);
  });

  it("should return empty 2D array unchanged", () => {
    const array: number[][] = [];
    const shuffledArray = shuffle2DArray(array);
    expect(shuffledArray).toEqual(array);
  });

  it("should return array with empty subarrays unchanged", () => {
    const array = [[], [], []];
    const shuffledArray = shuffle2DArray(array);
    expect(shuffledArray).toEqual(array);
  });

  it("should maintain the same length of 2D array and subarrays after shuffling", () => {
    const array = [
      [1, 2],
      [3, 4],
      [5, 6],
    ];
    const shuffledArray = shuffle2DArray(array);
    expect(shuffledArray.length).toBe(array.length);
    for (const [index, subArray] of shuffledArray.entries()) {
      expect(subArray.length).toBe(array[index].length);
    }
  });

  it("should shuffle 2D array with mixed types", () => {
    const array = [
      [1, "2"],
      ["3", 4],
      [5, "6"],
    ];
    const shuffledArray = shuffle2DArray(array);
    const originalFlat = array.flat().sort();
    const shuffledFlat = shuffledArray.flat().sort();
    expect(shuffledFlat).toEqual(originalFlat);

    expect(shuffledArray.length).toBe(array.length);
    for (const [index, subArray] of shuffledArray.entries()) {
      expect(subArray.length).toBe(array[index].length);
    }
  });

  it("should shuffle large 2D arrays", () => {
    const array = Array.from({ length: 100 }, (_, index) => [index, index + 1]);
    const shuffledArray = shuffle2DArray(array);
    const originalFlat = array.flat().sort((a, b) => a - b);
    const shuffledFlat = shuffledArray.flat().sort((a, b) => a - b);
    expect(shuffledFlat).toEqual(originalFlat);
    expect(shuffledArray.length).toBe(array.length);
    for (const [index, subArray] of shuffledArray.entries()) {
      expect(subArray.length).toBe(array[index].length);
    }

    let changedCount = 0;
    for (const [index, subArray] of shuffledArray.entries()) {
      if (JSON.stringify(subArray) !== JSON.stringify(array[index])) {
        changedCount++;
      }
    }
    expect(changedCount).toBeGreaterThan(0);
  });

  it("should handle subarrays of different lengths", () => {
    const array = [[1], [2, 3], [4, 5, 6]];
    const shuffledArray = shuffle2DArray(array);
    expect(shuffledArray.length).toBe(array.length);
    for (const [index, subArray] of shuffledArray.entries()) {
      expect(subArray.length).toBe(array[index].length);
    }
    // Verify the total number of elements remains the same
    const flatOriginal = array.flat();
    const flatShuffled = shuffledArray.flat();
    expect(flatShuffled.sort()).toEqual(flatOriginal.sort());
  });

  it("should not modify the original array", () => {
    const array = [
      [1, 2],
      [3, 4],
      [5, 6],
    ];
    const originalArray = array.map((subArray) => [...subArray]);
    shuffle2DArray(array);
    expect(array).toEqual(originalArray);
  });

  it("should maintain the total count of each unique element", () => {
    const array = [
      [1, 1],
      [2, 2],
      [1, 2],
    ];
    const shuffledArray = shuffle2DArray(array);
    const countElements = (arr: number[][]) => {
      const counts: Record<number, number> = {};
      for (const num of arr.flat()) {
        counts[num] = (counts[num] || 0) + 1;
      }
      return counts;
    };
    expect(countElements(shuffledArray)).toEqual(countElements(array));
  });

  it("should draw one random number less than there are elements", () => {
    const random = vi.spyOn(Math, "random");
    shuffle2DArray([[1, 2], [3]]);
    expect(random).toHaveBeenCalledTimes(2);
  });

  it("should move elements between rows", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    expect(shuffle2DArray([[1, 2], [], [3, 4]])).toEqual([[1, 4], [], [2, 3]]);
  });
});
