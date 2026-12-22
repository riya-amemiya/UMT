import { array, assert, integer, nat, property, string } from "fast-check";

import { string as stringValidator } from "@/Validate/string";
import { lengthBetween } from "@/Validate/string/lengthBetween";
import { maxLength } from "@/Validate/string/maxLength";
import { minLength } from "@/Validate/string/minLength";

describe("lengthBetween properties", () => {
  it("is the conjunction of minLength and maxLength", async () => {
    await assert(
      property(
        string({ unit: "grapheme" }),
        nat(20),
        nat(20),
        (value, min, max) => {
          expect(lengthBetween(min, max).validate(value)).toBe(
            minLength(min).validate(value) && maxLength(max).validate(value),
          );
        },
      ),
    );
  });

  it("accepts any number of code units inside the inclusive range", async () => {
    await assert(
      property(
        array(integer({ min: 0, max: 0xff_ff })),
        nat(5),
        nat(5),
        (codeUnits, below, above) => {
          const value = String.fromCharCode(...codeUnits);
          const { length } = codeUnits;
          expect(
            lengthBetween(length - below, length + above).validate(value),
          ).toBe(true);
          expect(
            lengthBetween(length + 1, length + 1 + above).validate(value),
          ).toBe(false);
          expect(
            lengthBetween(length - 1 - below, length - 1).validate(value),
          ).toBe(false);
        },
      ),
    );
  });

  it("rejects everything when the bounds are reversed", async () => {
    await assert(
      property(
        string(),
        nat(20),
        integer({ min: 1, max: 20 }),
        string(),
        (value, max, gap, message) => {
          expect(
            stringValidator([lengthBetween(max + gap, max, message)])(value),
          ).toEqual({ validate: false, message, type: "string" });
        },
      ),
    );
  });
});
