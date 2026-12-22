import {
  anything,
  array,
  assert,
  constantFrom,
  double,
  maxSafeNat,
  mixedCase,
  object,
  oneof,
  property,
  string as stringArbitrary,
  stringMatching,
  tuple,
} from "fast-check";

import { flexibleNumberConversion } from "@/Math/flexibleNumberConversion";

describe("flexibleNumberConversion properties", () => {
  it("returns numbers unchanged", async () => {
    await assert(
      property(double(), (value) => {
        expect(flexibleNumberConversion(value)).toBe(value);
      }),
    );
  });

  it("parses the string form of a number in any case with surrounding whitespace", async () => {
    const whitespace = stringMatching(/^[ \t\n]{0,3}$/);
    await assert(
      property(
        double({ noNaN: true }).map((value) => value + 0),
        whitespace,
        whitespace,
        (value, before, after) => {
          const text = `${before}${value}${after}`;
          expect(flexibleNumberConversion(text)).toBe(value);
          expect(flexibleNumberConversion(text.toUpperCase())).toBe(value);
        },
      ),
    );
  });

  it("extracts the leading number from a string with a unit", async () => {
    await assert(
      property(
        double({ noNaN: true, noDefaultInfinity: true }).map(
          (value) => value + 0,
        ),
        // A leading b, o or x would turn "0" into a radix prefix, and e starts
        // an exponent.
        stringMatching(/^[ac-df-np-wy-z%][a-z0-9.]{0,5}$/),
        (value, unit) => {
          expect(flexibleNumberConversion(`${value}${unit}`)).toBe(value);
        },
      ),
    );
  });

  it("reads hexadecimal, octal and binary literals in any case", async () => {
    await assert(
      property(
        tuple(
          maxSafeNat(),
          constantFrom(
            { prefix: "0x", radix: 16 },
            { prefix: "0o", radix: 8 },
            { prefix: "0b", radix: 2 },
          ),
        ).chain(([value, { prefix, radix }]) =>
          mixedCase(constantFrom(`${prefix}${value.toString(radix)}`)).map(
            (text) => ({ text, value }),
          ),
        ),
        ({ text, value }) => {
          expect(flexibleNumberConversion(text)).toBe(value);
        },
      ),
    );
  });

  it("returns 0 for null, undefined and the empty string", async () => {
    await assert(
      property(constantFrom(null, undefined, ""), (value) => {
        expect(flexibleNumberConversion(value)).toBe(0);
      }),
    );
  });

  it("returns NaN for objects, arrays and text that does not start with a number", async () => {
    await assert(
      property(
        oneof(
          object(),
          array(anything()),
          stringArbitrary({ unit: "grapheme" }).map((text) => `#${text}`),
        ),
        (value) => {
          expect(flexibleNumberConversion(value)).toBeNaN();
        },
      ),
    );
  });
});
