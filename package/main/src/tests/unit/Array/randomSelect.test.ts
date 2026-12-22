import { randomSelect } from "@/Array/randomSelect";

describe("randomSelect", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should randomly select the specified number of elements", () => {
    const array = [1, 2, 3, 4, 5];
    const result = randomSelect(array, 2);
    expect(result).toHaveLength(2);
    for (const item of result) {
      expect(array).toContain(item);
    }
  });

  it("should return elements equal to array length when count exceeds array length", () => {
    const array = [1, 2, 3];
    const result = randomSelect(array, 5);
    expect(result).toHaveLength(3);
    for (const item of result) {
      expect(array).toContain(item);
    }
  });

  it("should return an empty array when given an empty array", () => {
    const result = randomSelect([], 3);
    expect(result).toEqual([]);
    expect(randomSelect([], 3, true)).toHaveLength(0);
  });

  it("should return specified count with duplicates when allowDuplicates is true", () => {
    const array = [1, 2, 3];
    const result = randomSelect(array, 5, true);
    expect(result).toHaveLength(5);
    for (const item of result) {
      expect(array).toContain(item);
    }
  });

  it("should return specified count without duplicates when allowDuplicates is false", () => {
    const array = [1, 2, 3, 4, 5];
    const result = randomSelect(array, 3, false);
    expect(result).toHaveLength(3);
    for (const item of result) {
      expect(array).toContain(item);
    }
  });

  it("should return an empty array when count is negative", () => {
    const array = [1, 2, 3, 4, 5];
    const result = randomSelect(array, -1);
    expect(result).toEqual([]);
  });

  it("should return an empty array when count is zero", () => {
    const array = [1, 2, 3, 4, 5];
    const result = randomSelect(array, 0);
    expect(result).toEqual([]);
  });

  it("should work correctly for large arrays triggering optimization path", () => {
    const size = 1000;
    const array = Array.from({ length: size }, (_, i) => i);
    const count = 900; // 90%
    const result = randomSelect(array, count);
    expect(result).toHaveLength(count);
    const uniqueResult = new Set(result);
    expect(uniqueResult.size).toBe(count);
    for (const item of result) {
      expect(array).toContain(item);
    }
  });

  it("should skip duplicate indices when allowDuplicates is false (collision branch)", () => {
    const array = [10, 20, 30];
    let callCount = 0;
    // Force collision: pick index 0, then index 0 again (collision), then index 1
    vi.spyOn(Math, "random").mockImplementation(() => {
      callCount++;
      if (callCount <= 2) {
        return 0.0; // index 0 twice (second is collision)
      }
      return 0.4; // index 1
    });
    const result = randomSelect(array, 2, false);
    expect(result).toEqual([10, 20]);
  });

  it("should shuffle once when most elements are selected", () => {
    let calls = 0;
    vi.spyOn(Math, "random").mockImplementation(() => {
      calls++;
      if (calls > 2) {
        throw new Error("Too many random numbers");
      }
      return 0;
    });
    expect(randomSelect([1, 2, 3], 3).toSorted((a, b) => a - b)).toEqual([
      1, 2, 3,
    ]);
  });

  it("should round a fractional count down", () => {
    const array = [1, 2, 3, 4, 5];
    for (const allowDuplicates of [false, true]) {
      expect(randomSelect(array, 4.5, allowDuplicates)).toHaveLength(4);
      expect(randomSelect(array, 2.5, allowDuplicates)).toHaveLength(2);
      expect(randomSelect(array, 0.5, allowDuplicates)).toEqual([]);
      expect(randomSelect(array, -0.5, allowDuplicates)).toEqual([]);
    }
    expect(randomSelect([1], 0.9)).toEqual([]);
  });

  it("should return an empty array when count is NaN", () => {
    expect(randomSelect([1, 2, 3], Number.NaN)).toEqual([]);
    expect(randomSelect([1, 2, 3], Number.NaN, true)).toEqual([]);
  });
});
