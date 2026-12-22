import { quickSort } from "@/Array/quickSort";

const countComparisons = (keys: number[]) => {
  let count = 0;
  quickSort(keys, (a, b) => {
    count++;
    return a - b;
  });
  return count;
};

describe("quickSort", () => {
  it("should return an empty array when sorting an empty array", () => {
    expect(quickSort([])).toEqual([]);
  });

  it("should return the same array when it's already sorted", () => {
    expect(quickSort([1, 2, 3, 4, 5])).toEqual([1, 2, 3, 4, 5]);
  });

  it("should correctly sort a reverse-sorted array", () => {
    expect(quickSort([5, 4, 3, 2, 1])).toEqual([1, 2, 3, 4, 5]);
  });

  it("should correctly sort a random array", () => {
    expect(quickSort([3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5])).toEqual([
      1, 1, 2, 3, 3, 4, 5, 5, 5, 6, 9,
    ]);
  });

  it("should correctly sort an array with duplicate elements", () => {
    expect(quickSort([3, 3, 3, 2, 1, 1, 4, 4, 5])).toEqual([
      1, 1, 2, 3, 3, 3, 4, 4, 5,
    ]);
  });

  it("should correctly sort an array with large number of elements", () => {
    const largeArray = Array.from({ length: 10_000 }, () =>
      Math.floor(Math.random() * 10_000),
    );
    const sortedArray = [...largeArray].sort((a, b) => a - b);
    expect(quickSort(largeArray)).toEqual(sortedArray);
  });

  it("should correctly sort an array with negative numbers", () => {
    expect(quickSort([5, -1, 3, 2, 4, -5, 1, -2, 0])).toEqual([
      -5, -2, -1, 0, 1, 2, 3, 4, 5,
    ]);
  });

  it("should sort array in descending order", () => {
    expect(quickSort([1, 2, 3, 4, 5], (a, b) => b - a)).toEqual([
      5, 4, 3, 2, 1,
    ]);
  });

  it("should sort a portion of the array", () => {
    expect(quickSort([3, 1, 4, 1, 5], undefined, 1, 3)).toEqual([
      3, 1, 1, 4, 5,
    ]);
  });

  it("should return single-element array unchanged", () => {
    expect(quickSort([1])).toEqual([1]);
  });

  it("should handle compareFunction throwing an error", () => {
    const throwCompare = () => {
      throw new Error("Error during comparison");
    };
    expect(() => quickSort([3, 1, 4], throwCompare)).toThrow(
      "Error during comparison",
    );
  });

  describe("median of three cases", () => {
    it("should handle all elements equal", () => {
      expect(quickSort([5, 5, 5, 5, 5])).toEqual([5, 5, 5, 5, 5]);
    });

    it("should handle three-element arrays in all orders", () => {
      expect(quickSort([1, 2, 3])).toEqual([1, 2, 3]); // a < b < c
      expect(quickSort([1, 3, 2])).toEqual([1, 2, 3]); // a < c < b
      expect(quickSort([2, 1, 3])).toEqual([1, 2, 3]); // b < a < c
      expect(quickSort([2, 3, 1])).toEqual([1, 2, 3]); // b < c < a
      expect(quickSort([3, 1, 2])).toEqual([1, 2, 3]); // c < a < b
      expect(quickSort([3, 2, 1])).toEqual([1, 2, 3]); // c < b < a
    });
  });

  describe("insertion sort threshold cases", () => {
    it("should handle arrays at threshold size", () => {
      const arr = Array.from({ length: 10 }, (_, i) => 10 - i);
      expect(quickSort(arr)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    });

    it("should handle arrays below threshold size", () => {
      const arr = Array.from({ length: 5 }, (_, i) => 5 - i);
      expect(quickSort(arr)).toEqual([1, 2, 3, 4, 5]);
    });

    it("should handle custom threshold", () => {
      const arr = Array.from({ length: 20 }, (_, i) => 20 - i);
      expect(quickSort(arr, undefined, 0, arr.length - 1, 5)).toEqual(
        Array.from({ length: 20 }, (_, i) => i + 1),
      );
    });
  });

  describe("boundary conditions", () => {
    it("should handle invalid index ranges", () => {
      // Out of bounds indices should be clamped to valid range
      expect(quickSort([3, 1, 4, 1, 5], undefined, -1, 10)).toEqual([
        1, 1, 3, 4, 5,
      ]);
      expect(quickSort([3, 1, 4, 1, 5], undefined, 10, -1)).toEqual([
        3, 1, 4, 1, 5,
      ]);

      // When startIndex > endIndex, array should remain unchanged
      const arr = [3, 1, 4, 1, 5];
      expect(quickSort([...arr], undefined, 3, 1)).toEqual(arr);

      // Sorting empty range should not change array
      expect(quickSort([...arr], undefined, 2, 2)).toEqual(arr);
    });

    it("should handle two-element arrays", () => {
      expect(quickSort([2, 1])).toEqual([1, 2]);
      expect(quickSort([1, 2])).toEqual([1, 2]);
    });

    it("should handle arrays with all same value except one", () => {
      expect(quickSort([1, 1, 1, 0, 1])).toEqual([0, 1, 1, 1, 1]);
      expect(quickSort([1, 1, 1, 2, 1])).toEqual([1, 1, 1, 1, 2]);
    });
  });

  describe("amount of work", () => {
    // Shuffled values on which quickSort always finds a bad pivot, built with
    // the method of McIlroy's "A Killer Adversary for Quicksort"
    const createKiller = (length: number, sign: number) => {
      const values = new Array<number>(length).fill(length);
      let solid = 0;
      let candidate = 0;
      quickSort([...values.keys()], (a, b) => {
        if (values[a] === length && values[b] === length) {
          values[a === candidate ? a : b] = solid++;
        }
        candidate = values[a] === length ? a : b;
        return sign * (values[a] - values[b]);
      });
      return values.map((value) => sign * value);
    };

    it.each([
      { name: "ascending", key: (i: number) => i, limit: 8300 },
      { name: "descending", key: (i: number) => -i, limit: 8300 },
      { name: "equal", key: () => 1, limit: 8350 },
      { name: "two", key: (i: number) => i % 2, limit: 8550 },
      {
        name: "rising and falling",
        key: (i: number) => Math.min(i, 999 - i),
        limit: 22_900,
      },
      {
        name: "falling and rising",
        key: (i: number) => Math.max(i, 999 - i),
        limit: 22_900,
      },
      {
        name: "stepwise rising",
        key: (i: number) => Math.floor(i / 100),
        limit: 9200,
      },
      { name: "hundred", key: (i: number) => (i * 7919) % 100, limit: 10_650 },
    ])(
      "should need at most $limit comparisons for 1000 $name values",
      ({ key, limit }) => {
        const keys = Array.from({ length: 1000 }, (_, index) => key(index));
        expect(countComparisons(keys)).toBeLessThanOrEqual(limit);
      },
    );

    it("should partition down to one element when the threshold is 0", () => {
      expect(quickSort([1], undefined, 0, 0, 0)).toEqual([1]);
      expect(quickSort([3, 1, 2], undefined, 0, 2, 0)).toEqual([1, 2, 3]);
    });

    it("should only insert the elements of a short array", () => {
      expect(countComparisons([1, 1])).toBe(1);
    });

    it.each([1, -1])("should not recurse deeply for bad pivots", (sign) => {
      const keys = createKiller(300, sign);
      const { stackTraceLimit } = Error;
      Error.stackTraceLimit = 1000;
      let comparisons = 0;
      const depths: number[] = [];
      try {
        quickSort(keys, (a, b) => {
          if (comparisons % 50 === 0) {
            depths.push(new Error("depth").stack?.split("\n").length ?? 0);
          }
          comparisons++;
          return a - b;
        });
      } finally {
        Error.stackTraceLimit = stackTraceLimit;
      }
      expect(comparisons).toBeGreaterThan(10_000);
      expect(Math.max(...depths) - Math.min(...depths)).toBeLessThan(20);
    });
  });

  it("should not modify the original array", () => {
    const array = [3, 1, 2];
    expect(quickSort(array)).toEqual([1, 2, 3]);
    expect(array).toEqual([3, 1, 2]);
  });
});
