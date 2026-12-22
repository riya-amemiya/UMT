import { assert, double, integer, nat, oneof, property } from "fast-check";

import { formatBytes } from "@/Number/formatBytes";

const units = ["B", "KB", "MB", "GB", "TB", "PB"];
const bytes = oneof(
  integer(),
  double({ min: -1e21, max: 1e21, noNaN: true }),
  nat(6).chain((exponent) =>
    integer({ min: -2, max: 2 }).map((offset) => 1024 ** exponent + offset),
  ),
);
const decimals = nat(6);

describe("formatBytes properties", () => {
  it("picks the largest unit that does not exceed the absolute value", async () => {
    await assert(
      property(bytes, decimals, (size, places) => {
        const index = units.indexOf(formatBytes(size, places).split(" ")[1]);
        const absolute = Math.abs(size);
        expect(index).toBeGreaterThanOrEqual(0);
        expect(index === 0 || absolute >= 1024 ** index).toBe(true);
        expect(index === 5 || absolute < 1024 ** (index + 1)).toBe(true);
      }),
    );
  });

  it("prints the size to within half of the last decimal place", async () => {
    await assert(
      property(bytes, decimals, (size, places) => {
        const [value, unit] = formatBytes(size, places).split(" ");
        const exact = size / 1024 ** units.indexOf(unit);
        expect(Math.abs(Number(value) - exact)).toBeLessThanOrEqual(
          0.5 * 10 ** -places + 4 * Number.EPSILON * Math.abs(exact),
        );
      }),
    );
  });

  it("prints at most the requested decimals without trailing zeros or a negative zero", async () => {
    await assert(
      property(bytes, decimals, (size, places) => {
        const [value] = formatBytes(size, places).split(" ");
        const fraction = value.split(".")[1] ?? "";
        expect(fraction.length).toBeLessThanOrEqual(places);
        expect(fraction.endsWith("0")).toBe(false);
        expect(value).not.toBe("-0");
      }),
    );
  });

  it("uses two decimals by default", async () => {
    await assert(
      property(bytes, (size) => {
        expect(formatBytes(size)).toBe(formatBytes(size, 2));
      }),
    );
  });
});
