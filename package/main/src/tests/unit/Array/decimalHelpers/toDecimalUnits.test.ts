import { toDecimalUnits } from "@/Array/decimalHelpers/toDecimalUnits";

describe("toDecimalUnits", () => {
  it("should scale the decimal value of a number", () => {
    expect(toDecimalUnits(1.5, 3)).toBe(1500n);
    expect(toDecimalUnits(-0.07, 2)).toBe(-7n);
    expect(toDecimalUnits(3, 0)).toBe(3n);
  });

  it("should read numbers that print with an exponent", () => {
    expect(toDecimalUnits(1.5e-7, 9)).toBe(150n);
    expect(toDecimalUnits(1.5e21, 1)).toBe(15_000_000_000_000_000_000_000n);
  });
});
