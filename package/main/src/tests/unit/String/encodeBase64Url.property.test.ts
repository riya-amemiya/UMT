import { assert, property, string } from "fast-check";

import { encodeBase64Url } from "@/String/encodeBase64Url";
import { fromBase64 } from "@/String/fromBase64";

describe("encodeBase64Url properties", () => {
  it("emits only characters of the unpadded URL-safe alphabet", async () => {
    await assert(
      property(string({ unit: "binary" }), (text) => {
        expect(encodeBase64Url(text)).toMatch(/^[\w-]*$/);
        expect(encodeBase64Url(text)).toBe(
          encodeURIComponent(encodeBase64Url(text)),
        );
      }),
    );
  });

  it("uses the least number of characters for the UTF-8 bytes", async () => {
    await assert(
      property(string({ unit: "grapheme" }), (text) => {
        expect(encodeBase64Url(text)).toHaveLength(
          Math.ceil((new TextEncoder().encode(text).length * 4) / 3),
        );
      }),
    );
  });

  it("decodes as standard Base64 once - and _ are mapped back", async () => {
    await assert(
      property(
        string({ unit: "binary" }).filter((text) => !text.startsWith("\uFEFF")),
        (text) => {
          expect(
            fromBase64(
              encodeBase64Url(text).replaceAll("-", "+").replaceAll("_", "/"),
            ),
          ).toBe(text);
        },
      ),
      { examples: [["???>"], ["\u{1F600}?>"]] },
    );
  });
});
