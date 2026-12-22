import { array, assert, constantFrom, property, string } from "fast-check";

import { decodeBase64Url } from "@/String/decodeBase64Url";
import { encodeBase64Url } from "@/String/encodeBase64Url";
import { toBase64 } from "@/String/toBase64";

const text = string({ unit: "binary" });

describe("decodeBase64Url properties", () => {
  it("inverts encodeBase64Url", async () => {
    await assert(
      property(text, (value) => {
        expect(decodeBase64Url(encodeBase64Url(value))).toBe(value);
      }),
      { examples: [["\uFEFFa"]] },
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

  it("ignores ASCII whitespace between any characters", async () => {
    await assert(
      property(
        text,
        array(constantFrom("", "\t", "\n", "\f", "\r", " "), { minLength: 1 }),
        (value, gaps) => {
          const spaced = Array.from(
            encodeBase64Url(value),
            (char, index) => char + gaps[index % gaps.length],
          );
          expect(decodeBase64Url(gaps[0] + spaced.join(""))).toBe(value);
        },
      ),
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
