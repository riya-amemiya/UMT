import {
  assert,
  constantFrom,
  emailAddress,
  oneof,
  property,
  string,
  stringMatching,
  webPath,
  webUrl,
} from "fast-check";

import { string as stringValidator } from "@/Validate/string";
import { url } from "@/Validate/string/url";

describe("url properties", () => {
  it("accepts absolute web URLs in any letter case", async () => {
    await assert(
      property(
        webUrl({
          validSchemes: ["http", "https", "ftp", "ws"],
          withQueryParameters: true,
          withFragments: true,
        }),
        (value) => {
          expect(url().validate(value)).toBe(true);
          expect(url().validate(value.toUpperCase())).toBe(true);
        },
      ),
    );
  });

  it("accepts any RFC 3986 scheme followed by a colon", async () => {
    await assert(
      property(
        stringMatching(/^[A-Za-z][\d+.A-Za-z-]{0,8}$/),
        oneof(string({ unit: "binary" }), emailAddress()),
        (scheme, rest) => {
          expect(url().validate(`${scheme}:${rest}`)).toBe(true);
          expect(url().validate(scheme)).toBe(false);
        },
      ),
    );
  });

  it("rejects relative references and reports the message", async () => {
    await assert(
      property(
        constantFrom("/", "//", "./", "../", "?", "#", " ", "1", "_", "+", ":"),
        oneof(webPath(), webUrl(), string()),
        string(),
        (prefix, rest, message) => {
          expect(stringValidator([url(message)])(`${prefix}${rest}`)).toEqual({
            validate: false,
            message,
            type: "string",
          });
        },
      ),
    );
  });
});
