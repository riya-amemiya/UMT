import { assert, property, string } from "fast-check";

import { fromBase64 } from "@/String/fromBase64";
import { toBase64 } from "@/String/toBase64";

const textWithoutLeadingBom = string({ unit: "binary" }).filter(
  (text) => !text.startsWith("\uFEFF"),
);

describe("fromBase64 properties", () => {
  // Returns "a" for "\uFEFFa": the shared TextDecoder drops a leading byte
  // order mark. Expected "\uFEFFa".
  it.fails("inverts toBase64 for any text", async () => {
    await assert(
      property(string({ unit: "binary" }), (text) => {
        expect(fromBase64(toBase64(text))).toBe(text);
      }),
      { examples: [["\uFEFFa"]] },
    );
  });

  it("inverts toBase64 for text without a leading byte order mark", async () => {
    await assert(
      property(textWithoutLeadingBom, (text) => {
        expect(fromBase64(toBase64(text))).toBe(text);
      }),
    );
  });

  it("accepts input without padding", async () => {
    await assert(
      property(textWithoutLeadingBom, (text) => {
        expect(fromBase64(toBase64(text).replace(/=+$/, ""))).toBe(text);
      }),
    );
  });

  it("maps a byte that is invalid in UTF-8 to U+FFFD", async () => {
    await assert(
      property(string(), string(), (before, after) => {
        expect(fromBase64(btoa(`${before}\u00FF${after}`))).toBe(
          `${before}\uFFFD${after}`,
        );
      }),
    );
  });
});
