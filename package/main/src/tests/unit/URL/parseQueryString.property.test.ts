import {
  array,
  assert,
  constantFrom,
  property,
  string as stringArbitrary,
  tuple,
  webUrl,
} from "fast-check";

import { parseQueryString } from "@/URL/parseQueryString";

const text = stringArbitrary({ unit: "binary" });
const encode = (pairs: [string, string][]) =>
  pairs
    .map((pair) => pair.map((part) => encodeURIComponent(part)).join("="))
    .join("&");

describe("parseQueryString properties", () => {
  it("decodes every pair and keeps the last value of a repeated key", async () => {
    await assert(
      property(array(tuple(text, text)), (pairs) => {
        expect(
          new Map(Object.entries(parseQueryString(encode(pairs)))),
        ).toEqual(new Map(pairs));
      }),
    );
  });

  it("reads a raw query, a leading question mark and a full URL alike", async () => {
    await assert(
      property(
        webUrl(),
        array(tuple(text, text)),
        constantFrom("", "#fragment", "#?a=b"),
        (url, pairs, fragment) => {
          const query = encode(pairs);
          const expected = Object.entries(parseQueryString(query));
          expect(Object.entries(parseQueryString(`?${query}`))).toEqual(
            expected,
          );
          expect(
            Object.entries(parseQueryString(`${url}?${query}${fragment}`)),
          ).toEqual(expected);
        },
      ),
    );
  });

  it("reads a plus sign and %20 as a space", async () => {
    await assert(
      property(
        array(stringArbitrary({ unit: constantFrom("a", "é", "7") }), {
          minLength: 1,
        }),
        constantFrom("+", "%20"),
        (words, space) => {
          expect(parseQueryString(`q=${words.join(space)}`)["q"]).toBe(
            words.join(" "),
          );
        },
      ),
    );
  });

  // parseQueryString("?url=https://example.com") throws "Invalid URL"; the
  // result { url: "https://example.com" } is expected, because a raw query
  // string is accepted and a query may contain ":" and "/" unencoded.
  it.fails("reads a raw query whose value is an unencoded URL", async () => {
    await assert(
      property(
        webUrl().map((url) => url.replaceAll(/[%&+]/g, "")),
        (url) => {
          expect(parseQueryString(`?url=${url}`)).toEqual({ url });
        },
      ),
      { examples: [["https://example.com"]] },
    );
  });
});
