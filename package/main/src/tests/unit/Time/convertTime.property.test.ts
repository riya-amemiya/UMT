import {
  assert,
  constantFrom,
  double,
  integer,
  oneof,
  property,
} from "fast-check";

import { convertTime } from "@/Time/convertTime";
import { normalizeTimeUnit } from "@/Time/normalizeTimeUnit";

describe("convertTime properties", () => {
  const units = constantFrom(
    "milliseconds",
    "seconds",
    "minutes",
    "hours",
    "ms",
    "s",
    "m",
    "h",
  );
  const lengths = { ms: 1, s: 1000, m: 60_000, h: 3_600_000 };
  // Nonzero values below 1e-6 print in exponent notation, which the conversion
  // misreads; see the failing test below.
  const values = oneof(
    integer(),
    double({ min: 1e-6, max: 1e300, noNaN: true }),
    double({ min: -1e300, max: -1e-6, noNaN: true }),
    double({ min: 1e-6, max: 1e6, noNaN: true }),
  );
  // Converting takes about a dozen correctly rounded steps or powers of ten.
  const tolerance = (expected: number): number =>
    16 * Number.EPSILON * Math.abs(expected);

  it("scales by the ratio of the unit lengths", async () => {
    await assert(
      property(values, units, units, (value, from, to) => {
        const expected =
          (value * lengths[normalizeTimeUnit(from, "short")]) /
          lengths[normalizeTimeUnit(to, "short")];
        expect(
          Math.abs(convertTime(value, from, to) - expected),
        ).toBeLessThanOrEqual(tolerance(expected));
      }),
    );
  });

  it("is exact for integers converted to a smaller unit and back", async () => {
    await assert(
      property(integer(), units, (value, unit) => {
        const milliseconds = convertTime(value, unit, "ms");
        expect(milliseconds).toBe(
          value * lengths[normalizeTimeUnit(unit, "short")],
        );
        expect(convertTime(milliseconds, "ms", unit)).toBe(value);
      }),
    );
  });

  it("gives the same result for numbers and their decimal strings", async () => {
    await assert(
      property(values, units, units, (value, from, to) => {
        expect(convertTime(String(value), from, to)).toBe(
          convertTime(value, from, to),
        );
      }),
    );
  });

  it("does not distinguish long and short unit names", async () => {
    await assert(
      property(values, units, units, (value, from, to) => {
        expect(convertTime(value, from, to)).toBe(
          convertTime(
            value,
            normalizeTimeUnit(from, "short"),
            normalizeTimeUnit(to, "long"),
          ),
        );
      }),
    );
  });

  // multiplication and division drop the "." of the decimal string, which also
  // moves the exponent: 1.5e-7 seconds give 1.5e-10 instead of 1.5e-4 ms.
  it.fails("scales values that print in exponent notation", async () => {
    await assert(
      property(
        double({ min: 1e-9, max: 1e-7, noNaN: true }),
        units,
        units,
        (value, from, to) => {
          const expected =
            (value * lengths[normalizeTimeUnit(from, "short")]) /
            lengths[normalizeTimeUnit(to, "short")];
          expect(
            Math.abs(convertTime(value, from, to) - expected),
          ).toBeLessThanOrEqual(tolerance(expected));
        },
      ),
      { examples: [[1.5e-7, "s", "ms"]] },
    );
  });
});
