import { division } from "@/Math/division";

describe("division function", () => {
  describe("basic integer division", () => {
    it("should correctly divide integers", () => {
      expect(division(10, 2)).toBe(5);
      expect(division(30, 5)).toBe(6);
    });

    it("should handle large number divided by small number", () => {
      expect(division(1000, 10)).toBe(100);
      expect(division(10_000, 100)).toBe(100);
    });

    it("should handle small number divided by large number", () => {
      expect(division(10, 100)).toBe(0.1);
      expect(division(1, 1000)).toBe(0.001);
    });
  });

  describe("division with remainder", () => {
    it("should handle division with remainder when isFloor is true", () => {
      expect(division(7, 2, true)).toBe(3.5);
      expect(division(3, 5, true)).toBe(0.6);
    });

    it("should return quotient and remainder when isFloor is false", () => {
      expect(division(10, 3, false)).toEqual([3, 1]);
      expect(division(7, 2, false)).toEqual([3, 1]);
      expect(division(3, 5, false)).toEqual([0, 3]);
    });

    it("should handle large numbers with remainder", () => {
      expect(division(1000, 3, false)).toEqual([333, 1]);
      expect(division(10_000, 7, false)).toEqual([1428, 4]);
    });
  });

  describe("decimal numbers", () => {
    it("should handle decimal numbers with different lengths", () => {
      expect(division(10.5, 2.1)).toBe(5);
      expect(division(0.1, 0.2)).toBe(0.5);
      expect(division(0.001, 0.1)).toBe(0.01);
      expect(division(0.1, 0.001)).toBe(100);
      expect(division(0.0001, 0.01)).toBe(0.01);
    });

    it("should handle decimal numbers with same length", () => {
      expect(division(1.1, 2.2)).toBe(0.5);
      expect(division(0.01, 0.02)).toBe(0.5);
    });

    it("should handle complex decimal combinations", () => {
      expect(division(1.234_56, 2.1)).toBeCloseTo(0.587_885_714);
      expect(division(0.0001, 0.0003)).toBeCloseTo(0.333_333_333);
      expect(division(123.456, 0.789)).toBeCloseTo(156.4715);
    });

    it("should handle decimal numbers with remainder", () => {
      expect(division(1.5, 0.7, false)).toEqual([2, 1]);
      expect(division(0.123, 0.0456, false)).toEqual([2, 123]);
    });
  });

  describe("edge cases", () => {
    it("should return NaN for division by zero", () => {
      expect(division(1, 0)).toBe(Number.NaN);
      expect(division(-1, 0)).toBe(Number.NaN);
      expect(division(-1, 0, false)).toEqual([Number.NaN, Number.NaN]);
      expect(division(0, 0)).toBe(Number.NaN);
      expect(division(0, 0, false)).toEqual([Number.NaN, Number.NaN]);
    });

    it("should handle zero dividend", () => {
      expect(division(0, 1)).toBe(0);
      expect(division(0, -1)).toBe(-0);
      expect(division(0, 2, false)).toEqual([0, 0]);
      expect(division(0, -2, false)).toEqual([-0, 0]);
    });

    it("should handle negative numbers", () => {
      expect(division(-10, 2)).toBe(-5);
      expect(division(10, -2)).toBe(-5);
      expect(division(-10, -2)).toBe(5);
    });

    it("should handle negative decimals", () => {
      expect(division(-0.16, 0.2)).toBe(-0.8);
      expect(division(0.16, -0.2)).toBe(-0.8);
      expect(division(-0.16, -0.2)).toBe(0.8);
    });
  });

  it("should match native / for integers", () => {
    expect(division(10, 2)).toBe(10 / 2);
    expect(division(7, 2)).toBe(7 / 2);
    expect(division(1, 3)).toBe(1 / 3);
    expect(division(-10, 2)).toBe(-10 / 2);
    expect(division(10, -2)).toBe(10 / -2);
    expect(division(-10, -2)).toBe(-10 / -2);
    expect(division(1_000_000, 1_000_000)).toBe(1_000_000 / 1_000_000);
    expect(division(1.0, 2.0)).toBe(1 / 2);
  });

  it("should keep 0.1 / 0.2 exact", () => {
    expect(division(0.1, 0.2)).toBe(0.5);
  });

  it("should keep mixed integer and decimal exact", () => {
    expect(division(2, 0.5)).toBe(4);
    expect(division(0.5, 2)).toBe(0.25);
  });

  it("should round the quotient of decimals only once", () => {
    expect(division(0.3, 1)).toBe(0.3);
    expect(division(7, 0.25)).toBe(28);
    expect(division(29, 0.25, false)).toEqual([116, 4]);
  });

  it("should divide numbers that print with an exponent", () => {
    expect(division(1.5e-7, 1)).toBe(1.5e-7);
    expect(division(1.5e-30, 1)).toBe(1.5e-30);
    expect(division(1, 1e-30)).toBe(1e30);
    expect(division(1.5e21, 0.5)).toBe(3e21);
    expect(division(1.5e21, 7, false)).toEqual([
      Math.floor(1.5e21 / 7),
      1.5e21 % 7,
    ]);
  });

  it("should stay finite when only the scaled values overflow", () => {
    expect(division(1e308, 2.5)).toBe(4e307);
    expect(division(0.5, 1e308)).toBe(5e-309);
    expect(division(1e300, 1e-300)).toBe(Number.POSITIVE_INFINITY);
  });

  it("should round the quotient of long decimals only once", () => {
    expect(division(13.158_716_331_236_064, 44)).toBe(0.299_061_734_800_819_66);
    expect(division(1 / 3, 1e21)).toBe(3.333_333_333_333_333e-22);
    expect(division(1e21, 1.5e-7)).toBe(6.666_666_666_666_667e27);
    expect(division(-0.1, 1e21)).toBe(-1e-22);
  });

  it("should divide infinite numbers like the native operator", () => {
    expect(division(Number.POSITIVE_INFINITY, 2.5)).toBe(
      Number.POSITIVE_INFINITY,
    );
    expect(division(2.5, Number.NEGATIVE_INFINITY)).toBe(-0);
    expect(
      division(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY),
    ).toBeNaN();
    expect(division(Number.NaN, 2.5)).toBeNaN();
  });
});
