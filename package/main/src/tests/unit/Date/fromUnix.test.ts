import { fromUnix } from "@/Date/fromUnix";

describe("fromUnix", () => {
  it("creates a Date from seconds by default", () => {
    expect(fromUnix(0).getTime()).toBe(0);
    expect(fromUnix(1_700_000_000).getTime()).toBe(1_700_000_000_000);
  });

  it("creates a Date from milliseconds when unit is ms", () => {
    expect(fromUnix(1_700_000_000_123, "ms").getTime()).toBe(1_700_000_000_123);
  });

  it("creates a Date from seconds when unit is s", () => {
    expect(fromUnix(1_700_000_000, "s").getTime()).toBe(1_700_000_000_000);
  });

  it("treats an unknown unit as seconds", () => {
    // @ts-expect-error
    expect(fromUnix(1_700_000_000, "unknown").getTime()).toBe(
      1_700_000_000_000,
    );
  });

  it.each([
    [1.001, 1001],
    [1.0014, 1001],
    [1.0016, 1002],
    [-1.001, -1001],
    [-1.0016, -1002],
    [1_700_000_000.123, 1_700_000_000_123],
  ])("rounds %d seconds to the nearest millisecond", (seconds, expected) => {
    expect(fromUnix(seconds).getTime()).toBe(expected);
    expect(fromUnix(seconds, "s").getTime()).toBe(expected);
  });

  it.each([
    [1.4, 1],
    [1.6, 2],
    [-1.4, -1],
    [-1.6, -2],
  ])("rounds %d milliseconds to the nearest one", (value, expected) => {
    expect(fromUnix(value, "ms").getTime()).toBe(expected);
  });

  it("returns an Invalid Date for NaN", () => {
    expect(fromUnix(Number.NaN).getTime()).toBeNaN();
  });
});
