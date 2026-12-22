import { fuzzySearch } from "@/String/fuzzySearch";

describe("fuzzySearch", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should perform fuzzy string matching according to JSDoc example", () => {
    const result = fuzzySearch("hello", ["hello", "world", "helo", "help"]);
    expect(result).toContainEqual({ item: "hello", score: 1 });
    expect(result).toContainEqual({ item: "helo", score: 0.8 });
    expect(result).toContainEqual({ item: "help", score: 0.6 });
    expect(result).toHaveLength(3);
  });

  it("should find exact matches", () => {
    const result = fuzzySearch("test", ["test", "best", "rest"]);
    expect(result[0]).toEqual({ item: "test", score: 1 });
  });

  it("should sort results by score descending", () => {
    const result = fuzzySearch("test", ["test", "tests", "testing"]);
    for (let i = 0; i < result.length - 1; i++) {
      expect(result[i].score).toBeGreaterThanOrEqual(result[i + 1].score);
    }
  });

  it("should use custom threshold", () => {
    const highThreshold = fuzzySearch("hello", ["hello", "helo", "help"], 0.9);
    const lowThreshold = fuzzySearch("hello", ["hello", "helo", "help"], 0.3);
    expect(highThreshold.length).toBeLessThanOrEqual(lowThreshold.length);
  });

  it("should be case insensitive", () => {
    const result = fuzzySearch("Hello", ["HELLO", "hello", "Hello"]);
    expect(result).toHaveLength(3);
    expect(result.every((r) => r.score === 1)).toBe(true);
  });

  it("should handle empty query", () => {
    const result = fuzzySearch("", ["hello", "world"]);
    expect(result).toEqual([]);
  });

  it("should handle empty items array", () => {
    const result = fuzzySearch("hello", []);
    expect(result).toEqual([]);
  });

  it("should filter out items below threshold", () => {
    const result = fuzzySearch("hello", ["world", "xyz"], 0.8);
    expect(result).toEqual([]);
  });

  it("should handle single character matches", () => {
    const result = fuzzySearch("a", ["a", "b", "ab"]);
    expect(result).toContainEqual({ item: "a", score: 1 });
  });

  it("should handle special characters", () => {
    const result = fuzzySearch("hello!", ["hello!", "hello"]);
    expect(result[0]).toEqual({ item: "hello!", score: 1 });
  });

  it("should exclude items where minDistanceInRow passes but trueDistance exceeds threshold", () => {
    // query="ab", item="da", threshold=0.5
    // maxLength=2, maxAllowedDistance=1
    // Last DP row min is 1 (within threshold), but true distance is 2 (exceeds threshold)
    const result = fuzzySearch("ab", ["da"], 0.5);
    expect(result).toEqual([]);
  });

  it("should include an item whose score equals the threshold", () => {
    expect(fuzzySearch("hello", ["helo"], 0.8)).toEqual([
      { item: "helo", score: 0.8 },
    ]);
  });

  it("should include an item whose row minimum reaches the threshold early", () => {
    expect(fuzzySearch("hello", ["hexlo"], 0.8)).toEqual([
      { item: "hexlo", score: 0.8 },
    ]);
  });

  it("should not read an item whose length alone rules it out", () => {
    const spy = vi.spyOn(String.prototype, "charCodeAt");
    fuzzySearch("hello", ["hello world and more"]);
    const readCount = spy.mock.calls.length;
    spy.mockRestore();
    expect(readCount).toBe(0);
  });

  it("should stop reading an item once the threshold is out of reach", () => {
    const query = "a".repeat(20);
    const spy = vi.spyOn(String.prototype, "charCodeAt");
    fuzzySearch(query, ["b".repeat(20)], 0.9);
    const readCount = spy.mock.calls.length;
    spy.mockRestore();
    // Three rows of the 20 x 20 table, plus one read for each row
    expect(readCount).toBeLessThanOrEqual(63);
  });

  it("should return nothing for an empty query and an empty item", () => {
    expect(fuzzySearch("", [""])).toEqual([]);
  });

  it("should move a better match in front of a worse one", () => {
    expect(fuzzySearch("test", ["tests", "test"])).toEqual([
      { item: "test", score: 1 },
      { item: "tests", score: 0.8 },
    ]);
  });
});
