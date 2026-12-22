import {
  assert,
  constantFrom,
  double,
  integer,
  property,
  string,
} from "fast-check";

import { string as stringValidator } from "@/Validate/string";
import { numberString } from "@/Validate/string/numberString";

describe("numberString properties", () => {
  it("accepts the printed form of a number exactly when it is finite", async () => {
    await assert(
      property(double(), (value) => {
        expect(numberString().validate(String(value))).toBe(
          Number.isFinite(value),
        );
      }),
    );
  });

  it("accepts fixed, exponential and padded notations", async () => {
    await assert(
      property(
        double({ min: -1e20, max: 1e20, noNaN: true }),
        integer({ min: 0, max: 20 }),
        constantFrom("", " ", "\n", "\t "),
        (value, digits, padding) => {
          for (const text of [
            value.toFixed(digits),
            value.toExponential(digits),
          ]) {
            expect(numberString().validate(`${padding}${text}${padding}`)).toBe(
              true,
            );
          }
        },
      ),
    );
  });

  it("rejects a number followed by anything that is not numeric", async () => {
    await assert(
      property(
        integer(),
        constantFrom("px", "%", " 1", "..", "-", "e", "n", "_000", ",5"),
        string(),
        (value, suffix, message) => {
          expect(
            stringValidator([numberString(message)])(`${value}${suffix}`),
          ).toEqual({ validate: false, message, type: "string" });
        },
      ),
    );
  });
});
