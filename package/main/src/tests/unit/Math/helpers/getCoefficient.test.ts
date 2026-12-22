import { getCoefficient } from "@/Math/helpers/getCoefficient";

describe("getCoefficient", () => {
  it("should remove the decimal point", () => {
    expect(getCoefficient(1.23)).toBe(123);
    expect(getCoefficient(-0.05)).toBe(-5);
    expect(getCoefficient(42)).toBe(42);
  });

  it("should drop the exponent of small numbers", () => {
    expect(getCoefficient(1e-7)).toBe(1);
    expect(getCoefficient(-1.5e-7)).toBe(-15);
    expect(getCoefficient(Number.MIN_VALUE)).toBe(5);
  });

  it("should keep large numbers that print with an exponent", () => {
    expect(getCoefficient(1.23e21)).toBe(1.23e21);
    expect(getCoefficient(-1e300)).toBe(-1e300);
  });

  it("should keep NaN and infinities", () => {
    expect(getCoefficient(Number.NaN)).toBeNaN();
    expect(getCoefficient(Number.NEGATIVE_INFINITY)).toBe(
      Number.NEGATIVE_INFINITY,
    );
  });
});
