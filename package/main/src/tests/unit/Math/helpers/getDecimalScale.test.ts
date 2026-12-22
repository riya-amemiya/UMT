import { getDecimalScale } from "@/Math/helpers/getDecimalScale";

describe("getDecimalScale", () => {
  it("should count the digits after the decimal point", () => {
    expect(getDecimalScale(1.23)).toBe(2);
    expect(getDecimalScale(-0.001)).toBe(3);
    expect(getDecimalScale(0)).toBe(0);
    expect(getDecimalScale(100)).toBe(0);
  });

  it("should include the exponent of small numbers", () => {
    expect(getDecimalScale(1e-7)).toBe(7);
    expect(getDecimalScale(1.5e-7)).toBe(8);
    expect(getDecimalScale(-1.23e-20)).toBe(22);
    expect(getDecimalScale(Number.MIN_VALUE)).toBe(324);
  });

  it("should return 0 for large numbers that print with an exponent", () => {
    expect(getDecimalScale(1e21)).toBe(0);
    expect(getDecimalScale(1.23e21)).toBe(0);
    expect(getDecimalScale(Number.MAX_VALUE)).toBe(0);
  });

  it("should return 0 for NaN and infinities", () => {
    expect(getDecimalScale(Number.NaN)).toBe(0);
    expect(getDecimalScale(Number.NEGATIVE_INFINITY)).toBe(0);
  });
});
