import {
  array,
  assert,
  constantFrom,
  property,
  string,
  tuple,
} from "fast-check";

import { stripTags } from "@/String/stripTags";

const plainText = string({ unit: "grapheme" }).map((text) =>
  text.replaceAll(/[<>]/g, ""),
);
const tag = plainText.map((content) => `<${content}>`);
const brackets = string({ unit: constantFrom("<", ">", "/", "a", "\n") });

describe("stripTags properties", () => {
  it("keeps only the text around tags", async () => {
    await assert(
      property(array(tuple(plainText, tag)), plainText, (parts, tail) => {
        expect(
          stripTags(parts.map((part) => part.join("")).join("") + tail),
        ).toBe(parts.map(([text]) => text).join("") + tail);
      }),
    );
  });

  it("removes a tag that is split by another tag", async () => {
    await assert(
      property(
        plainText,
        plainText,
        tag,
        plainText,
        plainText,
        (before, head, inner, rest, after) => {
          expect(stripTags(`${before}<${head}${inner}${rest}>${after}`)).toBe(
            before + after,
          );
        },
      ),
      { examples: [["", "sc", "<script>", "ript", ""]] },
    );
  });

  it("leaves no closing bracket after an opening one", async () => {
    await assert(
      property(brackets, (text) => {
        expect(stripTags(text)).not.toMatch(/<.*>/s);
      }),
    );
  });

  it("is idempotent", async () => {
    await assert(
      property(brackets, (text) => {
        expect(stripTags(stripTags(text))).toBe(stripTags(text));
      }),
    );
  });

  it("keeps text without angle brackets unchanged", async () => {
    await assert(
      property(plainText, (text) => {
        expect(stripTags(text)).toBe(text);
      }),
    );
  });
});
