import { roundToTenDecimals } from "@/Math/calculator/roundToTenDecimals";

describe("roundToTenDecimals function", () => {
  test("should remove floating point noise", () => {
    expect(roundToTenDecimals(0.1 + 0.2)).toBe(0.3);
    expect(roundToTenDecimals(10 / 3)).toBe(3.333_333_333_3);
    expect(roundToTenDecimals(-1e-11)).toBeCloseTo(0, 15);
  });

  test("should keep numbers beyond the safe scaling range", () => {
    expect(roundToTenDecimals(964_374_239)).toBe(964_374_239);
    expect(roundToTenDecimals(262_839.59)).toBe(262_839.59);
    expect(roundToTenDecimals(1e300)).toBe(1e300);
    expect(roundToTenDecimals(Number.POSITIVE_INFINITY)).toBe(
      Number.POSITIVE_INFINITY,
    );
  });
});
