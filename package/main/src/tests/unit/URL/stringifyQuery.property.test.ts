import {
  assert,
  dictionary,
  property,
  string as stringArbitrary,
} from "fast-check";

import { buildUrl } from "@/URL/buildUrl";
import { parseQueryString } from "@/URL/parseQueryString";
import { stringifyQuery } from "@/URL/stringifyQuery";

const text = stringArbitrary({ unit: "binary" });
const parameters = dictionary(text, text);

describe("stringifyQuery properties", () => {
  it("is read back by URLSearchParams as the same ordered pairs", async () => {
    await assert(
      property(parameters, (input) => {
        expect([...new URLSearchParams(stringifyQuery(input))]).toEqual(
          Object.entries(input),
        );
      }),
    );
  });

  it("is inverted by parseQueryString", async () => {
    await assert(
      property(parameters, (input) => {
        expect(Object.entries(parseQueryString(stringifyQuery(input)))).toEqual(
          Object.entries(input),
        );
      }),
    );
  });

  it("percent-encodes everything outside the form-urlencoded safe set", async () => {
    await assert(
      property(parameters, (input) => {
        const encode = (part: string) =>
          encodeURIComponent(part)
            .replaceAll(
              /[!'()~]/g,
              (character) =>
                `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
            )
            .replaceAll("%20", "+");
        expect(stringifyQuery(input)).toBe(
          Object.entries(input)
            .map(([key, value]) => `${encode(key)}=${encode(value)}`)
            .join("&"),
        );
      }),
    );
  });

  it("writes the query that buildUrl appends", async () => {
    await assert(
      property(dictionary(text, text, { minKeys: 1 }), (input) => {
        expect(`https://example.com/?${stringifyQuery(input)}`).toBe(
          buildUrl("https://example.com", input),
        );
      }),
    );
  });
});
