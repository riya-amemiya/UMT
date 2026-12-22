import { randomInt } from "@/Random/randomInt";

describe("randomInt", () => {
  it("returns integers within the closed interval", () => {
    for (let index = 0; index < 200; index += 1) {
      const value = randomInt(1, 6);
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThanOrEqual(6);
    }
  });

  it("returns the bound when min equals max", () => {
    expect(randomInt(3, 3)).toBe(3);
  });

  it("supports negative ranges", () => {
    for (let index = 0; index < 50; index += 1) {
      const value = randomInt(-3, 3);
      expect(value).toBeGreaterThanOrEqual(-3);
      expect(value).toBeLessThanOrEqual(3);
    }
  });

  it("ceils the lower bound and floors the upper bound", () => {
    for (let index = 0; index < 50; index += 1) {
      const value = randomInt(0.4, 5.7);
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThanOrEqual(5);
    }
  });

  it("stays in the interval when its width overflows", () => {
    const max = 2 ** 1023;
    const random = vi.spyOn(Math, "random");
    try {
      random.mockReturnValue(0);
      expect(randomInt(-max, max)).toBe(-max);
      expect(randomInt(-Number.MAX_VALUE, max)).toBe(-Number.MAX_VALUE);
      random.mockReturnValue(0.5);
      expect(randomInt(-max, max)).toBe(0);
      expect(randomInt(-Number.MAX_VALUE, Number.MAX_VALUE)).toBe(0);
      random.mockReturnValue(0.75);
      expect(randomInt(-max, max)).toBe(max / 2);
      random.mockReturnValue(1 - 2 ** -53);
      expect(randomInt(-max, max)).toBe(max - 2 ** 971);
    } finally {
      random.mockRestore();
    }
  });
});
