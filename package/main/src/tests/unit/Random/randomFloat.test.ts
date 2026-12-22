import { randomFloat } from "@/Random/randomFloat";

describe("randomFloat", () => {
  it("returns values within the half-open interval", () => {
    for (let index = 0; index < 100; index += 1) {
      const value = randomFloat(5, 10);
      expect(value).toBeGreaterThanOrEqual(5);
      expect(value).toBeLessThan(10);
    }
  });

  it("returns the lower bound when min equals max", () => {
    expect(randomFloat(7, 7)).toBe(7);
  });

  it("supports negative ranges", () => {
    for (let index = 0; index < 50; index += 1) {
      const value = randomFloat(-5, -1);
      expect(value).toBeGreaterThanOrEqual(-5);
      expect(value).toBeLessThan(-1);
    }
  });

  it("stays in the interval when its width overflows", () => {
    const max = 2 ** 1023;
    const random = vi.spyOn(Math, "random");
    try {
      random.mockReturnValue(0);
      expect(randomFloat(-max, max)).toBe(-max);
      expect(randomFloat(-Number.MAX_VALUE, max)).toBe(-Number.MAX_VALUE);
      random.mockReturnValue(0.5);
      expect(randomFloat(-max, max)).toBe(0);
      expect(randomFloat(-Number.MAX_VALUE, Number.MAX_VALUE)).toBe(0);
      random.mockReturnValue(0.75);
      expect(randomFloat(-max, max)).toBe(max / 2);
      random.mockReturnValue(1 - 2 ** -53);
      expect(randomFloat(-max, max)).toBe(max - 2 ** 971);
    } finally {
      random.mockRestore();
    }
  });

  it("returns the number below max when the sum rounds up to max", () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(1 - 2 ** -53);
    try {
      expect(randomFloat(1, 2)).toBe(2 - Number.EPSILON);
      expect(randomFloat(-2, -1)).toBe(-1 - Number.EPSILON);
    } finally {
      random.mockRestore();
    }
  });

  it("keeps the precision of the smallest numbers", () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0.4);
    try {
      expect(randomFloat(0, 3 * Number.MIN_VALUE)).toBe(Number.MIN_VALUE);
    } finally {
      random.mockRestore();
    }
  });
});
