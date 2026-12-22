import { parseDecimal } from "@/Math/helpers/parseDecimal";

describe("parseDecimal", () => {
  it.each([
    [0, 0n, 0],
    [42, 42n, 0],
    [-1.23, -123n, -2],
    [0.05, 5n, -2],
    [1.5e-7, 15n, -8],
    [1e-7, 1n, -7],
    [1.5e21, 15n, 20],
    [1e300, 1n, 300],
  ])("splits %d", (value, coefficient, exponent) => {
    expect(parseDecimal(value)).toEqual([coefficient, exponent]);
  });
});
