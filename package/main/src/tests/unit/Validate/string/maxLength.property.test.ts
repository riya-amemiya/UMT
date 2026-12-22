import { array, assert, integer, nat, property, string } from "fast-check";

import { string as stringValidator } from "@/Validate/string";
import { maxLength } from "@/Validate/string/maxLength";

describe("maxLength properties", () => {
  it("accepts a string exactly when slicing to the limit keeps it whole", async () => {
    await assert(
      property(
        array(integer({ min: 0, max: 0xff_ff })),
        nat(12),
        (codeUnits, limit) => {
          const value = String.fromCharCode(...codeUnits);
          expect(maxLength(limit).validate(value)).toBe(
            value.slice(0, limit) === value,
          );
        },
      ),
    );
  });

  it("stays satisfied for every part of an accepted string", async () => {
    await assert(
      property(
        string({ unit: "grapheme" }),
        nat(20),
        nat(20),
        (value, start, end) => {
          expect(
            maxLength(value.length).validate(value.slice(start, end)),
          ).toBe(true);
        },
      ),
    );
  });

  it("gives its message to string() one character past the limit", async () => {
    await assert(
      property(string({ unit: "binary" }), string(), (value, message) => {
        const validator = stringValidator([maxLength(value.length, message)]);
        expect(validator(value).message).toBe("");
        expect(validator(`${value}x`).message).toBe(message);
      }),
    );
  });
});
