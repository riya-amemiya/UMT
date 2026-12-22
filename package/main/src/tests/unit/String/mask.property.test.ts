import { assert, constantFrom, nat, property, string } from "fast-check";

import { mask } from "@/String/mask";

const text = string({ unit: "grapheme" });
const character = string({ maxLength: 1, minLength: 1, unit: "binary" });

describe("mask properties", () => {
  it("keeps both ends and masks one character per hidden code point", async () => {
    await assert(
      property(
        text,
        text,
        text,
        constantFrom("*", "#", "●", "😀"),
        (head, middle, tail, char) => {
          expect(
            mask(head + middle + tail, {
              char,
              end: [...tail].length,
              start: [...head].length,
            }),
          ).toBe(head + [...middle].map(() => char).join("") + tail);
        },
      ),
    );
  });

  it("returns text that both visible ends cover unchanged", async () => {
    await assert(
      property(string({ unit: "binary" }), nat(20), nat(20), (value, a, b) => {
        const { length } = [...value];
        expect(mask(value, { end: b, start: Math.max(a, length - b) })).toBe(
          value,
        );
      }),
    );
  });

  it("shows one code point on each side by default", async () => {
    await assert(
      property(character, text, character, (first, middle, last) => {
        expect(mask(first + middle + last)).toBe(
          first + "*".repeat([...middle].length) + last,
        );
      }),
    );
  });
});
