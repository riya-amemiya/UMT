import { array, assert, constantFrom, property, string } from "fast-check";

import { deleteSpaces } from "@/String/deleteSpaces";
import { normalizeWhitespace } from "@/String/normalizeWhitespace";

const spacedText = array(
  string({ unit: "binary" }).chain((text) =>
    constantFrom(" ", "\t", "\n", "\r", "\u00A0", "\u3000", "\u2028").map(
      (space) => text + space,
    ),
  ),
).map((parts) => parts.join(""));

describe("deleteSpaces properties", () => {
  it("keeps exactly the characters that trimming does not remove", async () => {
    await assert(
      property(spacedText, (text) => {
        expect(deleteSpaces(text)).toBe(
          [...text].filter((char) => char.trim() !== "").join(""),
        );
      }),
    );
  });

  it("equals normalizeWhitespace without its single spaces", async () => {
    await assert(
      property(spacedText, (text) => {
        expect(deleteSpaces(text)).toBe(
          normalizeWhitespace(text).replaceAll(" ", ""),
        );
      }),
    );
  });
});
