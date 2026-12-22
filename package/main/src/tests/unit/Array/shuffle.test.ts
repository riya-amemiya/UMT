import { shuffle } from "@/Array/shuffle";

describe("shuffle function", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should shuffle array elements", () => {
    const array = Array.from({ length: 20 }, (_, i) => i + 1);
    const shuffledArray = shuffle(array);
    expect(shuffledArray).not.toEqual(array);
    expect(shuffledArray.sort((a, b) => a - b)).toEqual(
      array.sort((a, b) => a - b),
    );
  });

  it("should return empty array unchanged", () => {
    const array: number[] = [];
    const shuffledArray = shuffle(array);
    expect(shuffledArray).toEqual(array);
  });

  it("should maintain the same length after shuffling", () => {
    const array = [1, 2, 3, 4, 5];
    const shuffledArray = shuffle(array);
    expect(shuffledArray.length).toBe(array.length);
  });

  it("should shuffle array with mixed strings and numbers", () => {
    const array = Array.from({ length: 20 }, (_, i) =>
      i % 2 === 0 ? i : String(i),
    );
    const shuffledArray = shuffle(array);
    expect(shuffledArray).not.toEqual(array);
    const sortFn = (a: string | number, b: string | number) =>
      String(a).localeCompare(String(b));
    expect(shuffledArray.sort(sortFn)).toEqual(array.sort(sortFn));
  });

  it("should shuffle large arrays", () => {
    const array = Array.from({ length: 1000 }, (_, index) => index);
    const shuffledArray = shuffle(array);
    expect(shuffledArray).not.toEqual(array);
    expect(shuffledArray.sort((a, b) => a - b)).toEqual(
      array.sort((a, b) => a - b),
    );
  });

  it("should return single-element array unchanged", () => {
    const array = [1];
    const shuffledArray = shuffle(array);
    expect(shuffledArray).toEqual(array);
  });

  it("should maintain frequency of duplicate elements", () => {
    const array = [1, 1, 2, 2, 3, 3];
    const shuffledArray = shuffle(array);
    const countElements = (arr: number[]) =>
      arr.reduce(
        (acc, curr) => {
          acc[curr] = (acc[curr] || 0) + 1;
          return acc;
        },
        {} as Record<number, number>,
      );

    expect(countElements(shuffledArray)).toEqual(countElements(array));
  });

  it("should handle array of objects", () => {
    const array = Array.from({ length: 20 }, (_, i) => ({
      id: i + 1,
      value: `val${i + 1}`,
    }));
    const shuffledArray = shuffle(array);
    expect(shuffledArray).not.toEqual(array);
    expect(shuffledArray.map((obj) => obj.id).sort((a, b) => a - b)).toEqual(
      array.map((obj) => obj.id).sort((a, b) => a - b),
    );
  });

  it("should not modify the original array", () => {
    const array = [1, 2, 3, 4, 5];
    const originalArray = [...array];
    shuffle(array);
    expect(array).toEqual(originalArray);
  });

  it("should swap every element with the drawn index up to its own", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    expect(shuffle([1, 2, 3, 4])).toEqual([1, 4, 2, 3]);
  });

  it("should draw one random number less than there are elements", () => {
    const random = vi.spyOn(Math, "random");
    shuffle([1, 2, 3]);
    expect(random).toHaveBeenCalledTimes(2);
  });

  it("should keep the hole of an element that draws its own index", () => {
    vi.spyOn(Math, "random").mockReturnValue(1 - Number.EPSILON);
    const array = new Array<number>(3);
    array[0] = 1;
    expect(shuffle(array)).toStrictEqual(array);
  });
});
