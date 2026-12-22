import { assert, property, string as stringArbitrary } from "fast-check";

import { decodeBase58ToString } from "@/Crypto/decodeBase58ToString";
import { encodeBase58 } from "@/Crypto/encodeBase58";

const BYTE_ORDER_MARK = "\uFEFF";

// TextDecoder drops a leading byte order mark, so such text is not restored.
const textWithoutByteOrderMark = stringArbitrary({ unit: "binary" }).filter(
  (text) => !text.startsWith(BYTE_ORDER_MARK),
);

describe("decodeBase58ToString properties", () => {
  it("restores any text without a leading byte order mark", async () => {
    await assert(
      property(textWithoutByteOrderMark, (text) => {
        expect(decodeBase58ToString(encodeBase58(text))).toBe(text);
      }),
    );
  });

  it("replaces a byte that is never valid UTF-8 with U+FFFD", async () => {
    await assert(
      property(
        textWithoutByteOrderMark,
        stringArbitrary({ unit: "binary" }),
        (before, after) => {
          const encoder = new TextEncoder();
          expect(
            decodeBase58ToString(
              encodeBase58(
                new Uint8Array([
                  ...encoder.encode(before),
                  0xff,
                  ...encoder.encode(after),
                ]),
              ),
            ),
          ).toBe(`${before}\uFFFD${after}`);
        },
      ),
    );
  });
});
