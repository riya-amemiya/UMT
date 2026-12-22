import { isExponential } from "@/Math/helpers/isExponential";

describe("isExponential", () => {
  it("should be true below 1e-6, where strings use an exponent", () => {
    expect(isExponential(9.99e-7)).toBe(true);
    expect(isExponential(-1.5e-7)).toBe(true);
    expect(isExponential(Number.MIN_VALUE)).toBe(true);
  });

  it("should be false for zero and from 1e-6 on", () => {
    expect(isExponential(0)).toBe(false);
    expect(isExponential(-0)).toBe(false);
    expect(isExponential(0.000_001)).toBe(false);
    expect(isExponential(-0.1)).toBe(false);
    expect(isExponential(Number.NaN)).toBe(false);
    expect(isExponential(Number.POSITIVE_INFINITY)).toBe(false);
  });
});
