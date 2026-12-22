import { scaleByPowerOfTen } from "@/Math/helpers/scaleByPowerOfTen";

describe("scaleByPowerOfTen", () => {
  it("should scale by exact powers of ten", () => {
    expect(scaleByPowerOfTen(15, -1)).toBe(1.5);
    expect(scaleByPowerOfTen(15, 1)).toBe(150);
    expect(scaleByPowerOfTen(15, 0)).toBe(15);
    expect(scaleByPowerOfTen(-1, 9)).toBe(-1_000_000_000);
    expect(scaleByPowerOfTen(3, -22)).toBe(3e-22);
    expect(scaleByPowerOfTen(3, 22)).toBe(3e22);
  });

  it("should multiply natively while the power of ten is exact", () => {
    expect(scaleByPowerOfTen(5.1, 8)).toBe(5.1 * 1e8);
    expect(scaleByPowerOfTen(7.1, 22)).toBe(7.1 * 1e22);
  });

  it("should round once for powers of ten that are not exact", () => {
    for (let exponent = 23; exponent <= 300; exponent++) {
      expect(scaleByPowerOfTen(3, exponent)).toBe(Number(`3e${exponent}`));
      expect(scaleByPowerOfTen(3, -exponent)).toBe(Number(`3e-${exponent}`));
    }
  });
});
