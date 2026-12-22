import { assert, integer, property, string } from "fast-check";

import { toFullWidth } from "@/String/toFullWidth";
import { toHalfWidth } from "@/String/toHalfWidth";

describe("toFullWidth properties", () => {
  it("is reversed by toHalfWidth on text without full-width alphanumerics", async () => {
    await assert(
      property(
        string({ unit: "grapheme" }).map((text) =>
          text.replaceAll(/[０-９Ａ-Ｚａ-ｚ]/g, ""),
        ),
        (text) => {
          expect(toHalfWidth(toFullWidth(text))).toBe(text);
        },
      ),
    );
  });

  it("replaces every ASCII alphanumeric with its compatibility variant", async () => {
    await assert(
      property(string(), (text) => {
        const converted = [...toFullWidth(text)];
        expect(converted).toHaveLength(text.length);
        expect(converted.join("").normalize("NFKC")).toBe(text);
        expect(converted.join("")).not.toMatch(/[\dA-Za-z]/);
      }),
    );
  });

  it("changes nothing but ASCII alphanumerics", async () => {
    await assert(
      property(
        string({ unit: "binary" }).map((text) =>
          text.replaceAll(/[\dA-Za-z]/g, ""),
        ),
        (text) => {
          expect(toFullWidth(text)).toBe(text);
        },
      ),
    );
  });

  it("is idempotent", async () => {
    await assert(
      property(string(), integer({ max: 20, min: 0 }), (text, split) => {
        const converted = toFullWidth(text);
        expect(toFullWidth(converted)).toBe(converted);
        expect(toFullWidth(converted.slice(0, split) + text.slice(split))).toBe(
          converted,
        );
      }),
    );
  });
});
