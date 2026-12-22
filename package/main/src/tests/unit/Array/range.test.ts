import { range } from "@/Array/range";

describe("range", () => {
  test("should generate an array of consecutive numbers from -5 to 5", () => {
    const result = range(-5, 5);
    expect(result).toEqual([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4]);
  });

  test("should generate an array of consecutive numbers from 1 to 10", () => {
    const result = range(1, 10);
    expect(result).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  test("should return an empty array when start equals end", () => {
    expect(range(0, 0)).toEqual([]);
    expect(range(5, 5)).toEqual([]);
  });

  test("should generate an array of consecutive numbers from 0 to start", () => {
    const result = range(5);
    expect(result).toEqual([0, 1, 2, 3, 4]);
  });

  test("should generate an array with specified step", () => {
    expect(range(0, 10, 2)).toEqual([0, 2, 4, 6, 8]);
    expect(range(0, 5, 0.5)).toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5]);
  });

  test("should handle negative step", () => {
    expect(range(5, 0, -1)).toEqual([5, 4, 3, 2, 1]);
    expect(range(0, -5, -1)).toEqual([0, -1, -2, -3, -4]);
    expect(range(10, 5, -2)).toEqual([10, 8, 6]);
  });

  test("should handle step of zero", () => {
    expect(range(0, 5, 0)).toEqual([]); // Avoid infinite loop
  });

  test("should handle start greater than end", () => {
    expect(range(10, 5)).toEqual([]); // Returns empty array when start > end
  });

  test("should handle floating point steps", () => {
    expect(range(0, 1, 0.2)).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
  });

  test("should handle single step from 0 to start", () => {
    expect(range(3, undefined, 2)).toEqual([0, 2]);
  });

  test("should exclude end when a decimal step reaches it", () => {
    expect(range(0, 1, 0.1)).toEqual([
      0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9,
    ]);
    expect(range(0.5, 0, -0.1)).toEqual([0.5, 0.4, 0.3, 0.2, 0.1]);
  });

  test("should start with the start value itself", () => {
    expect(range(922_337_205, 922_337_207)).toEqual([922_337_205, 922_337_206]);
    expect(range(2 ** 53 - 4, 2 ** 53, 2)).toEqual([2 ** 53 - 4, 2 ** 53 - 2]);
    expect(range(4.400_859_323_637_008, 6)).toEqual([
      4.400_859_323_637_008, 5.400_859_323_637_008,
    ]);
    expect(range(-0, -2, -1)).toEqual([0, -1]);
  });

  test("should keep steps with more than ten decimals", () => {
    expect(range(0, 5e-11, 1e-11)).toEqual([0, 1e-11, 2e-11, 3e-11, 4e-11]);
    expect(range(0, 5e-30, 1e-30)).toEqual([0, 1e-30, 2e-30, 3e-30, 4e-30]);
    expect(range(0, 1, 1 / 3)).toEqual([
      0, 0.333_333_333_333_333_3, 0.666_666_666_666_666_6,
    ]);
  });

  test("should be exact for steps with many digits", () => {
    expect(range(1, 2.4, 0.475_072_639_326_126_1)).toEqual([
      1, 1.475_072_639_326_126_2, 1.950_145_278_652_252_2,
    ]);
    expect(range(0, 3e7, 10_313_655.323_631_661)).toEqual([
      0, 10_313_655.323_631_661, 20_627_310.647_263_322,
    ]);
  });

  test("should round every value once when the numbers get large", () => {
    expect(range(1e15, 1e15 + 9, 0.5).slice(0, 4)).toEqual([
      1e15,
      1e15 + 0.5,
      1e15 + 1,
      1e15 + 1.5,
    ]);
    expect(range(0, 1e16, 2_500_000_000_000_000.5)).toEqual([
      0, 2_500_000_000_000_000.5, 5_000_000_000_000_001,
      7_500_000_000_000_001.5,
    ]);
  });

  test("should reach the last step before a large decimal end", () => {
    expect(range(1e15, 1e15 + 5.5)).toEqual([
      1e15,
      1e15 + 1,
      1e15 + 2,
      1e15 + 3,
      1e15 + 4,
      1e15 + 5,
    ]);
  });
});
