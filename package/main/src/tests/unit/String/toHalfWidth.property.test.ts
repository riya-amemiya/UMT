import { array, assert, integer, oneof, property, string } from "fast-check";

import { toFullWidth } from "@/String/toFullWidth";
import { toHalfWidth } from "@/String/toHalfWidth";

const fullWidthAlphanumeric = oneof(
  integer({ max: 0xff_19, min: 0xff_10 }),
  integer({ max: 0xff_3a, min: 0xff_21 }),
  integer({ max: 0xff_5a, min: 0xff_41 }),
).map((code) => String.fromCodePoint(code));

describe("toHalfWidth properties", () => {
  it("replaces every full-width alphanumeric with its ASCII form", async () => {
    await assert(
      property(string({ unit: fullWidthAlphanumeric }), (text) => {
        expect(toHalfWidth(text)).toBe(text.normalize("NFKC"));
        expect(toFullWidth(toHalfWidth(text))).toBe(text);
      }),
    );
  });

  it("changes nothing but full-width alphanumerics", async () => {
    await assert(
      property(
        array(
          oneof(
            string({ unit: "binary" }),
            integer({ max: 0xff_ef, min: 0xff_00 }).map((code) =>
              String.fromCodePoint(code),
            ),
          ),
        ),
        (parts) => {
          const text = parts.join("").replaceAll(/[０-９Ａ-Ｚａ-ｚ]/g, "");
          expect(toHalfWidth(text)).toBe(text);
        },
      ),
    );
  });

  it("converts mixed text one character at a time", async () => {
    await assert(
      property(
        array(oneof(string({ unit: "grapheme" }), fullWidthAlphanumeric)),
        (parts) => {
          expect(toHalfWidth(parts.join(""))).toBe(
            parts.map((part) => toHalfWidth(part)).join(""),
          );
        },
      ),
    );
  });
});
