import { shiftDecimal } from "@/Math/helpers/shiftDecimal";

describe("shiftDecimal", () => {
  it("should move the decimal point in both directions", () => {
    expect(shiftDecimal(1.23, 2)).toBe(123);
    expect(shiftDecimal(123, -2)).toBe(1.23);
    expect(shiftDecimal(-15, -30)).toBe(-1.5e-29);
  });

  it("should combine the shift with the exponent of the number", () => {
    expect(shiftDecimal(1.5e-29, 30)).toBe(15);
    expect(shiftDecimal(1.5e21, -21)).toBe(1.5);
  });

  it("should return zero and non-finite values unchanged", () => {
    expect(shiftDecimal(0, 5)).toBe(0);
    expect(shiftDecimal(-0, 5)).toBe(-0);
    expect(shiftDecimal(Number.POSITIVE_INFINITY, -400)).toBe(
      Number.POSITIVE_INFINITY,
    );
    expect(shiftDecimal(Number.NaN, 5)).toBeNaN();
  });
});
