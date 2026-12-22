import { assert, property, string } from "fast-check";

import { capitalize } from "@/String/capitalize";
import { uncapitalize } from "@/String/uncapitalize";

describe("capitalize properties", () => {
  it("uppercases the first code point and keeps the rest verbatim", async () => {
    await assert(
      property(
        string({ maxLength: 1, minLength: 1, unit: "binary" }),
        string({ unit: "binary" }),
        (first, rest) => {
          expect(capitalize(first + rest)).toBe(first.toUpperCase() + rest);
        },
      ),
      {
        examples: [
          ["\u{10428}", "\u{10428}"],
          ["ß", "a"],
        ],
      },
    );
  });

  it("is idempotent", async () => {
    await assert(
      property(string({ unit: "grapheme" }), (text) => {
        expect(capitalize(capitalize(text))).toBe(capitalize(text));
      }),
    );
  });

  it("absorbs a preceding uncapitalize on ASCII text", async () => {
    await assert(
      property(string(), (text) => {
        expect(capitalize(uncapitalize(text))).toBe(capitalize(text));
      }),
    );
  });
});
