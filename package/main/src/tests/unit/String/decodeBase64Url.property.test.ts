import { assert, property, string } from "fast-check";

import { decodeBase64Url } from "@/String/decodeBase64Url";
import { encodeBase64Url } from "@/String/encodeBase64Url";
import { toBase64 } from "@/String/toBase64";

// fromBase64 drops a leading byte order mark; see its property tests.
const text = string({ unit: "binary" }).filter(
  (value) => !value.startsWith("\uFEFF"),
);

describe("decodeBase64Url properties", () => {
  it("inverts encodeBase64Url", async () => {
    await assert(
      property(text, (value) => {
        expect(decodeBase64Url(encodeBase64Url(value))).toBe(value);
      }),
    );
  });

  it("accepts padded input", async () => {
    await assert(
      property(text, (value) => {
        const encoded = encodeBase64Url(value);
        expect(
          decodeBase64Url(
            encoded.padEnd(Math.ceil(encoded.length / 4) * 4, "="),
          ),
        ).toBe(value);
      }),
    );
  });

  it("accepts the standard Base64 alphabet", async () => {
    await assert(
      property(text, (value) => {
        expect(decodeBase64Url(toBase64(value))).toBe(value);
      }),
      { examples: [["???>"]] },
    );
  });
});
