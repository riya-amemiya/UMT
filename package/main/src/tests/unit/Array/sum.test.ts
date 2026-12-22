import { sum } from "@/Array/sum";
describe("sum function", () => {
  it("should calculate sum of integer numbers", () => {
    expect(sum([1, 2, 3])).toBe(6);
    expect(sum([10, 20, 30])).toBe(60);
    expect(sum([-1, -2, -3])).toBe(-6);
    expect(sum([])).toBe(0);
  });

  it("should calculate sum of decimal numbers", () => {
    expect(sum([0.1, 0.2, 0.3])).toBe(0.6);
    expect(sum([1.1, 2.2, 3.3])).toBe(6.6);
    expect(sum([0.1, 0.02, 0.003])).toBe(0.123);
  });

  it("should handle mixed integer and decimal numbers", () => {
    expect(sum([1, 2.5, 3.7])).toBe(7.2);
    expect(sum([-1.5, 2, -3.7])).toBe(-3.2);
  });

  it("should handle large numbers", () => {
    const largeNum = 1_000_000_000; // 10^9
    expect(sum([largeNum, largeNum])).toBe(2 * largeNum);
    expect(sum([largeNum, -largeNum])).toBe(0);
    expect(sum([largeNum, 1, -1])).toBe(largeNum);

    const mediumNum = 1_000_000; // 10^6
    const count = 1000;
    const arr = new Array(count).fill(mediumNum);
    expect(sum(arr)).toBe(mediumNum * count);
  });

  it("should handle very small numbers", () => {
    const smallNum = Number.MIN_VALUE;
    expect(sum([smallNum, smallNum])).toBe(2 * smallNum);
    expect(sum([smallNum, -smallNum])).toBe(0);
  });

  it("should handle JavaScript number precision", () => {
    // Testing number precision handling
    expect(sum([0.1, 0.2])).toBeCloseTo(0.3, 10);
    expect(sum([0.1, 0.2, 0.3, 0.4, 0.5])).toBeCloseTo(1.5, 10);
  });

  it("should maintain precision for many decimal places", () => {
    expect(sum([0.0001, 0.0002, 0.0003])).toBe(0.0006);
    expect(sum([1.234_56, 2.345_67, 3.456_78])).toBeCloseTo(7.037_01, 5);
  });

  it("should keep small numbers that print with an exponent", () => {
    expect(sum([1.5e-7])).toBe(1.5e-7);
    expect(sum([0.5, 1e-7])).toBe(0.500_000_1);
  });

  it("should stay finite when only the scaled values overflow", () => {
    expect(sum([1e308, 0.25])).toBe(1e308);
    expect(sum([1e300, 1e-300])).toBe(1e300);
  });

  it("should return the only element unchanged", () => {
    for (const value of [
      4.400_859_323_637_008,
      0.123_456_789_012_345_68,
      1e-300,
      1.002_137_319_917_042e-244,
      Number.MIN_VALUE,
    ]) {
      expect(sum([value])).toBe(value);
      expect(sum([-value])).toBe(-value);
    }
  });

  it("should round the exact sum once", () => {
    expect(sum([1e15, 0.5])).toBe(1_000_000_000_000_000.5);
    expect(sum([2 ** 52, 0.3, 0.3])).toBe(2 ** 52 + 1);
    expect(sum([2 ** 53, 1, 1])).toBe(2 ** 53 + 2);
    expect(sum([2 ** 53, 1, -(2 ** 53)])).toBe(1);
    expect(sum([1e308, 1e308, -1e308])).toBe(1e308);
    expect(sum([1e-20, 3e-22, 0.5, -0.5])).toBe(1.03e-20);
  });

  it("should follow the native rules for non-finite numbers", () => {
    const infinity = Number.POSITIVE_INFINITY;
    expect(sum([0.5, infinity])).toBe(infinity);
    expect(sum([infinity, 0.5, 1e21])).toBe(infinity);
    expect(sum([-infinity, 1])).toBe(-infinity);
    expect(sum([infinity, -infinity])).toBeNaN();
    expect(sum([Number.NaN, 0.5])).toBeNaN();
  });
});
