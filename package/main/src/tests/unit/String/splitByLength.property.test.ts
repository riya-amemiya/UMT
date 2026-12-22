import { assert, integer, property, string } from "fast-check";

import { splitByLength } from "@/String/splitByLength";

const text = string({ unit: "binary" });
const size = integer({ max: 20, min: 1 });

describe("splitByLength properties", () => {
  it("restores the text when the chunks are joined", async () => {
    await assert(
      property(text, size, (value, length) => {
        expect(splitByLength(value, length).join("")).toBe(value);
      }),
    );
  });

  it("fills every chunk with length code points except possibly the last", async () => {
    await assert(
      property(text, size, (value, length) => {
        const chunks = splitByLength(value, length);
        expect(chunks).toHaveLength(Math.ceil([...value].length / length));
        for (const chunk of chunks.slice(0, -1)) {
          expect([...chunk]).toHaveLength(length);
        }
        expect(chunks).not.toContain("");
      }),
    );
  });

  it("never splits a surrogate pair", async () => {
    await assert(
      property(string({ unit: "grapheme" }), size, (value, length) => {
        for (const chunk of splitByLength(value, length)) {
          expect(chunk).not.toMatch(/\p{Surrogate}/u);
        }
      }),
      { examples: [["\u{1F600}\u{1F600}", 1]] },
    );
  });
});
