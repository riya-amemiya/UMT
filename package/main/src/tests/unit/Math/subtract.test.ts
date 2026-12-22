import { subtract } from "@/Math/subtract";

describe("subtract function", () => {
  test.each([
    { a: [1, 1], expected: 0 },
    { a: [1.1, 1], expected: 0.1 },
    { a: [1, 1.1], expected: -0.1 },
    { a: [1, 1, 1], expected: -1 },
    { a: [5, 2, 1], expected: 2 },
    { a: [10, 1, 1, 1], expected: 7 },
    { a: [7], expected: 7 },
    { a: [0, 0, 0], expected: 0 },
    { a: [1.0, 2.0, 3.0], expected: -4 },
    { a: [1_000_000_000, 1_000_000_000], expected: 0 },
  ])("subtracting $a should result in $expected", ({ a, expected }) => {
    expect(subtract(...a)).toBe(expected);
  });

  describe("floating point precision", () => {
    it("should handle floating point precision correctly", () => {
      // These operations would normally have floating point errors
      expect(subtract(0.3, 0.1)).toBe(0.2);
      expect(subtract(0.7, 0.1)).toBe(0.6);
      expect(subtract(1.0, 0.9)).toBe(0.1);
    });

    it("should handle multiple decimal places", () => {
      expect(subtract(0.123_45, 0.000_01)).toBe(0.123_44);
      expect(subtract(1.234_56, 0.000_01, 0.000_02)).toBe(1.234_53);
    });

    it("should keep mixed integer and decimal exact", () => {
      expect(subtract(2, 0.3)).toBe(1.7);
    });
  });

  it("should match native - for integers", () => {
    expect(subtract(2, 3)).toBe(2 - 3);
    expect(subtract(5, 2, 1)).toBe(5 - 2 - 1);
    expect(subtract(10, 1, 1, 1)).toBe(10 - 1 - 1 - 1);
    expect(subtract(-10, 4, 6)).toBe(-10 - 4 - 6);
  });

  it("should keep 0.3 - 0.1 exact", () => {
    expect(subtract(0.3, 0.1)).toBe(0.2);
  });

  it("should subtract numbers that print with an exponent", () => {
    expect(subtract(1, 1.5e-7)).toBe(0.999_999_85);
    expect(subtract(1.5e-7, 0.5e-7)).toBe(1e-7);
    expect(subtract(1.5e21, 0.5)).toBe(1.5e21);
  });

  it("should stay finite when only the scaled values overflow", () => {
    expect(subtract(1e308, 0.25)).toBe(1e308);
    expect(subtract(1e300, 1e-300)).toBe(1e300);
  });

  it("should stay within rounding error for numbers with 16 digits or more", () => {
    expect(subtract(1.1, 0.123_456_789_012_345_68)).toBeCloseTo(
      0.976_543_210_987_654_3,
      14,
    );
  });

  it("should round the exact difference once for numbers with many digits", () => {
    expect(subtract(1.1, 0.123_456_789_012_345_68)).toBe(
      0.976_543_210_987_654_3,
    );
    expect(subtract(0.6, 273_550_967, -3, 12, 5e-8)).toBe(
      -273_550_975.400_000_04,
    );
    expect(subtract(3, -68.471, 12, 1e-300)).toBe(59.471);
    expect(subtract(1e-300, 35.9)).toBe(-35.9);
    expect(subtract(2 ** 52, 0.3, 0.3)).toBe(4_503_599_627_370_495.5);
  });

  it("should not lose integers beyond 2 ** 53", () => {
    expect(subtract(2 ** 53, -1, -1)).toBe(2 ** 53 + 2);
  });

  it("should throw without arguments", () => {
    expect(() => subtract()).toThrow(
      new TypeError("subtract requires at least one number"),
    );
  });

  it("should follow the native rules for non-finite numbers", () => {
    expect(subtract(9.5, Number.NEGATIVE_INFINITY)).toBe(
      Number.POSITIVE_INFINITY,
    );
    expect(subtract(9.5, Number.POSITIVE_INFINITY)).toBe(
      Number.NEGATIVE_INFINITY,
    );
    expect(subtract(Number.NaN, 0.5)).toBeNaN();
  });
});
