import { assert, property, string } from "fast-check";

import { capitalize } from "@/String/capitalize";
import { uncapitalize } from "@/String/uncapitalize";

describe("uncapitalize properties", () => {
  it("lowercases the first code point and keeps the rest verbatim", async () => {
    await assert(
      property(
        string({ maxLength: 1, minLength: 1, unit: "binary" }),
        string({ unit: "binary" }),
        (first, rest) => {
          expect(uncapitalize(first + rest)).toBe(first.toLowerCase() + rest);
        },
      ),
      { examples: [["\u{10400}", "\u{10400}"]] },
    );
  });

  it("is idempotent", async () => {
    await assert(
      property(string({ unit: "grapheme" }), (text) => {
        expect(uncapitalize(uncapitalize(text))).toBe(uncapitalize(text));
      }),
    );
  });

  it("absorbs a preceding capitalize on ASCII text", async () => {
    await assert(
      property(string(), (text) => {
        expect(uncapitalize(capitalize(text))).toBe(uncapitalize(text));
      }),
    );
  });
});
