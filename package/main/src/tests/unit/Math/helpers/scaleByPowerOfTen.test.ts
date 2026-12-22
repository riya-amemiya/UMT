import { scaleByPowerOfTen } from "@/Math/helpers/scaleByPowerOfTen";

describe("scaleByPowerOfTen", () => {
  it("should scale by exact powers of ten", () => {
    expect(scaleByPowerOfTen(15, -1)).toBe(1.5);
    expect(scaleByPowerOfTen(15, 1)).toBe(150);
    expect(scaleByPowerOfTen(15, 0)).toBe(15);
    expect(scaleByPowerOfTen(3, -22)).toBe(3e-22);
    expect(scaleByPowerOfTen(3, 22)).toBe(3e22);
  });

  it("should round once for powers of ten that are not exact", () => {
    for (let exponent = 23; exponent <= 300; exponent++) {
      expect(scaleByPowerOfTen(3, exponent)).toBe(Number(`3e${exponent}`));
      expect(scaleByPowerOfTen(3, -exponent)).toBe(Number(`3e-${exponent}`));
    }
  });
});
