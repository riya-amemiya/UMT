import { array, assert, integer, nat, property, string } from "fast-check";

import { string as stringValidator } from "@/Validate/string";
import { maxLength } from "@/Validate/string/maxLength";
import { minLength } from "@/Validate/string/minLength";

describe("minLength properties", () => {
  it("accepts a string exactly when padding to the limit changes nothing", async () => {
    await assert(
      property(
        array(integer({ min: 0, max: 0xff_ff })),
        nat(12),
        (codeUnits, limit) => {
          const value = String.fromCharCode(...codeUnits);
          expect(minLength(limit).validate(value)).toBe(
            value.padEnd(limit) === value,
          );
        },
      ),
    );
  });

  it("is the complement of maxLength with the limit below", async () => {
    await assert(
      property(string({ unit: "grapheme" }), nat(20), (value, limit) => {
        expect(minLength(limit).validate(value)).toBe(
          !maxLength(limit - 1).validate(value),
        );
      }),
    );
  });

  it("gives its message to string() one character below the limit", async () => {
    await assert(
      property(string({ unit: "binary" }), string(), (value, message) => {
        const validator = stringValidator([
          minLength(value.length + 1, message),
        ]);
        expect(validator(value).message).toBe(message);
        expect(validator(`${value}x`).message).toBe("");
      }),
    );
  });
});
