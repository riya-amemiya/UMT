import { array, assert, integer, nat, property, string } from "fast-check";

import { string as stringValidator } from "@/Validate/string";
import { exactLength } from "@/Validate/string/exactLength";
import { lengthBetween } from "@/Validate/string/lengthBetween";

describe("exactLength properties", () => {
  it("counts UTF-16 code units", async () => {
    await assert(
      property(
        array(integer({ min: 0, max: 0xff_ff })),
        nat(12),
        (codeUnits, length) => {
          expect(
            exactLength(length).validate(String.fromCharCode(...codeUnits)),
          ).toBe(codeUnits.length === length);
        },
      ),
    );
  });

  it("is lengthBetween with equal bounds", async () => {
    await assert(
      property(string({ unit: "grapheme" }), nat(20), (value, length) => {
        expect(exactLength(length).validate(value)).toBe(
          lengthBetween(length, length).validate(value),
        );
      }),
    );
  });

  it("gives its message to string() once a character is added", async () => {
    await assert(
      property(string({ unit: "binary" }), string(), (value, message) => {
        const validator = stringValidator([exactLength(value.length, message)]);
        expect(validator(value).message).toBe("");
        expect(validator(`${value}x`).message).toBe(message);
      }),
    );
  });
});
