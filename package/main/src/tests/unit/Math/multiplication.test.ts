import { multiplication } from "@/Math/multiplication";

describe("multiplication function", () => {
  describe("basic integer multiplication", () => {
    it("should multiply two positive integers", () => {
      expect(multiplication(2, 3)).toBe(6);
      expect(multiplication(10, 20)).toBe(200);
    });

    it("should multiply multiple positive integers", () => {
      expect(multiplication(2, 3, 4)).toBe(24);
      expect(multiplication(1, 2, 3, 4, 5)).toBe(120);
    });
  });

  describe("decimal number multiplication", () => {
    it("should handle decimal multiplication without floating point errors", () => {
      expect(multiplication(0.1, 0.2)).toBeCloseTo(0.02);
      expect(multiplication(0.1, 0.2, 0.3)).toBeCloseTo(0.006);
      expect(multiplication(1.23, 4.56)).toBeCloseTo(5.6088);
    });

    it("should handle mixed integer and decimal multiplication", () => {
      expect(multiplication(0.5, 2)).toBe(1);
      expect(multiplication(0.1, 10)).toBe(1);
      expect(multiplication(1.5, 2, 3)).toBe(9);
    });
  });

  describe("edge cases", () => {
    it("should handle negative numbers", () => {
      expect(multiplication(-2, 3)).toBe(-6);
      expect(multiplication(2, -3)).toBe(-6);
      expect(multiplication(-2, -3)).toBe(6);
    });

    it("should handle zero", () => {
      expect(multiplication(0, 5)).toBe(0);
      expect(multiplication(5, 0)).toBe(0);
      expect(multiplication(0, 0)).toBe(0);
      expect(multiplication(-0, 5)).toBe(-0);
    });

    it("should handle multiplication by one", () => {
      expect(multiplication(1, 5)).toBe(5);
      expect(multiplication(5, 1)).toBe(5);
      expect(multiplication(1, 1)).toBe(1);
    });

    it("should handle very small numbers", () => {
      expect(multiplication(0.0001, 0.0001)).toBeCloseTo(0.000_000_01);
      expect(multiplication(0.000_01, 0.000_01)).toBeCloseTo(0.000_000_000_1);
    });
  });

  describe("numbers that print with an exponent", () => {
    it("should count the exponent as decimal places", () => {
      expect(multiplication(1.5e-7, 2)).toBe(3e-7);
      expect(multiplication(1.5e21, 0.5)).toBe(7.5e20);
      expect(multiplication(1.5e-20, 1.5e-20)).toBe(2.25e-40);
      expect(multiplication(1e-30, 1e25)).toBe(0.000_01);
    });

    it("should round the exact decimal product once when the scaled values are not safe integers", () => {
      expect(multiplication(1e-200, 1e-200)).toBe(0);
      expect(multiplication(1.5e300, 1.5e-300, 1e300)).toBe(2.25e300);
      expect(multiplication(1.7e308, 0.5)).toBe(8.5e307);
      expect(multiplication(23.5, 1e150)).toBe(2.35e151);
      expect(multiplication(1e150, 1.5)).toBe(1.5e150);

      // 310 decimal places
      const factors = new Array<number>(31).fill(0.000_012_345_6);
      expect(multiplication(...factors)).toBe(
        Number(`${123_456n ** 31n}e-310`),
      );
    });

    it("should follow the native rules for non-finite numbers", () => {
      expect(multiplication(1.5, Number.NEGATIVE_INFINITY)).toBe(
        Number.NEGATIVE_INFINITY,
      );
      expect(multiplication(1.5, Number.NaN)).toBeNaN();
    });
  });

  it("should stay within rounding error for long fractions", () => {
    expect(
      multiplication(0.123_456_789_012_345, 9.876_543_210_987_65),
    ).toBeCloseTo(1.219_326_311_370_208_6, 14);
  });
});
