import {
  assert,
  constantFrom,
  oneof,
  property,
  string as stringArbitrary,
  stringMatching,
  webPath,
  webUrl,
} from "fast-check";

import { isAbsoluteUrl } from "@/URL/isAbsoluteUrl";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

describe("isAbsoluteUrl properties", () => {
  it("accepts any RFC 3986 scheme followed by a colon and any text", async () => {
    await assert(
      property(
        stringMatching(/^[A-Za-z][A-Za-z0-9+.-]*$/),
        stringArbitrary({ unit: "binary" }),
        (scheme, rest) => {
          expect(isAbsoluteUrl(`${scheme}:${rest}`)).toBe(true);
        },
      ),
    );
  });

  it("requires every character before the first colon to fit the scheme", async () => {
    await assert(
      property(
        stringArbitrary({
          unit: oneof(
            constantFrom("a", "Z", "k", "7", "+", "-", ".", ":", "/"),
            constantFrom(" ", "\n", "_", "%", "é", "\u212A", "\u017F"),
          ),
        }),
        (text) => {
          const [scheme, ...rest] = text.split(":");
          expect(isAbsoluteUrl(text)).toBe(
            rest.length > 0 &&
              scheme.length > 0 &&
              LETTERS.includes(scheme[0]) &&
              [...scheme].every((character) =>
                `${LETTERS}0123456789+-.`.includes(character),
              ),
          );
        },
      ),
    );
  });

  it("tells web URLs from their protocol-relative form and their path", async () => {
    await assert(
      property(webUrl(), webPath(), (url, path) => {
        expect(isAbsoluteUrl(url)).toBe(true);
        expect(isAbsoluteUrl(url.slice(url.indexOf("//")))).toBe(false);
        expect(isAbsoluteUrl(path)).toBe(false);
      }),
    );
  });
});
