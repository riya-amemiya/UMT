import { roundOf } from "@/Math/roundOf";

describe("roundOf function", () => {
  describe("basic rounding", () => {
    it("should round to default precision (0)", () => {
      expect(roundOf(1.111_111_111_111)).toBe(1);
      expect(roundOf(1.555_555_555_555)).toBe(2);
      expect(roundOf(1.499_999_999_999)).toBe(1);
    });

    it("should round to specified decimal places", () => {
      expect(roundOf(1.111_111_111_111, 2)).toBe(1.11);
      expect(roundOf(1.555_555_555_555, 2)).toBe(1.56);
      expect(roundOf(1.499_999_999_999, 2)).toBe(1.5);
    });

    it("should handle increasing precision", () => {
      const value = 1.111_111_111_111;
      expect(roundOf(value, 1)).toBe(1.1);
      expect(roundOf(value, 2)).toBe(1.11);
      expect(roundOf(value, 3)).toBe(1.111);
      expect(roundOf(value, 4)).toBe(1.1111);
      expect(roundOf(value, 5)).toBe(1.111_11);
    });
  });

  describe("edge cases", () => {
    it("should handle negative numbers", () => {
      expect(roundOf(-1.234, 2)).toBe(-1.23);
      expect(roundOf(-1.235, 2)).toBe(-1.24);
    });

    it("should handle zero with different precisions", () => {
      expect(roundOf(0, 0)).toBe(0);
      expect(roundOf(0, 2)).toBe(0);
      expect(roundOf(0.0, 4)).toBe(0);
    });

    it("should handle negative precision", () => {
      expect(roundOf(1234.5678, -1)).toBe(1230);
      expect(roundOf(1234.5678, -2)).toBe(1200);
    });
  });

  it("should return exact multiples for large negative precision", () => {
    expect(roundOf(123_456, -5)).toBe(100_000);
    expect(roundOf(30_000, -4)).toBe(30_000);
    expect(roundOf(-262_182_957, -5)).toBe(-262_200_000);
  });
});
