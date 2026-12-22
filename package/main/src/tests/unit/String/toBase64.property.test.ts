import { assert, property, string } from "fast-check";

import { toBase64 } from "@/String/toBase64";

describe("toBase64 properties", () => {
  it("encodes the UTF-8 bytes of the text", async () => {
    await assert(
      property(string({ unit: "binary" }), (text) => {
        expect(toBase64(text)).toBe(
          btoa(String.fromCodePoint(...new TextEncoder().encode(text))),
        );
      }),
    );
  });

  it("emits padded groups of four characters of the Base64 alphabet", async () => {
    await assert(
      property(string({ unit: "grapheme" }), (text) => {
        const encoded = toBase64(text);
        expect(encoded).toMatch(/^[\d+/A-Za-z]*={0,2}$/);
        expect(encoded).toHaveLength(
          Math.ceil(new TextEncoder().encode(text).length / 3) * 4,
        );
      }),
    );
  });
});
