import { getRangeLength } from "@/Array/rangeHelpers/getRangeLength";

describe("getRangeLength", () => {
  it("should count integer steps", () => {
    expect(getRangeLength(0, 10, 3)).toBe(4);
    expect(getRangeLength(0, 9, 3)).toBe(3);
    expect(getRangeLength(5, 0, -2)).toBe(3);
    expect(getRangeLength(2 ** 53 - 5, 2 ** 53, 1)).toBe(5);
  });

  it("should return 0 when no step comes before end", () => {
    expect(getRangeLength(5, 5, 1)).toBe(0);
    expect(getRangeLength(5, 0, 1)).toBe(0);
    expect(getRangeLength(0.5, 5, -0.1)).toBe(0);
  });

  it("should exclude end when floating point noise separates it from a step", () => {
    expect(getRangeLength(0, 1, 0.1)).toBe(10);
    expect(getRangeLength(0.01, 16.01, 1)).toBe(16);
    expect(getRangeLength(0, 1.1 * 3, 1.1)).toBe(3);
    expect(getRangeLength(1, 0, -0.1)).toBe(10);
    expect(getRangeLength(0, 21, 0.7)).toBe(30);
    expect(getRangeLength(1.05, 8.05, 1)).toBe(7);
  });

  it("should count steps of any fraction like exact arithmetic", () => {
    for (let parts = 1; parts <= 30; parts++) {
      for (let distance = 1; distance <= 60; distance++) {
        for (const step of [1, 2, 7]) {
          expect(
            getRangeLength(-20 / parts, (distance - 20) / parts, step / parts),
          ).toBe(Math.ceil(distance / step));
        }
      }
    }
  });

  it("should count a step just before a decimal end", () => {
    expect(getRangeLength(7, 10.3, 0.1)).toBe(33);
  });

  it("should count the last step before a large decimal end", () => {
    expect(getRangeLength(1e15, 1e15 + 5.5, 1)).toBe(6);
    expect(getRangeLength(1e15 + 5.5, 1e15, -1)).toBe(6);
    expect(getRangeLength(1e15, 1e15 + 5.5, 0.1)).toBe(55);
    expect(getRangeLength(-4e15, 0.1, 1e15)).toBe(5);
  });

  it("should exclude end when it is the result of a calculation", () => {
    expect(getRangeLength(0, 0.1 + 0.2, 0.1)).toBe(3);
    expect(getRangeLength(0, 0.1 * 3 * 10, 1)).toBe(3);
    expect(getRangeLength(0, 1, 1 / 3)).toBe(3);
    expect(getRangeLength(0.1 * 3 * 10, 0, -1)).toBe(3);
    expect(getRangeLength(0, 3000.000_000_000_000_5, 1000)).toBe(3);
    // 2 - 0.29 - 0.29 - 0.29 - 0.29 - 0.29 - 0.29
    expect(getRangeLength(2, 0.259_999_999_999_999_84, -0.29)).toBe(6);
  });

  it("should return 0 when an unlimited end is in the other direction", () => {
    expect(getRangeLength(0, Number.NEGATIVE_INFINITY, 1)).toBe(0);
    expect(getRangeLength(0, Number.POSITIVE_INFINITY, -1)).toBe(0);
  });
});
