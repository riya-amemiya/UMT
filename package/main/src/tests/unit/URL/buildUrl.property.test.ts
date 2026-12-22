import {
  assert,
  dictionary,
  property,
  string as stringArbitrary,
  webUrl,
} from "fast-check";

import { buildUrl } from "@/URL/buildUrl";

const text = stringArbitrary({ unit: "binary" });
const base = webUrl({ withQueryParameters: true, withFragments: true });

describe("buildUrl properties", () => {
  it("appends the parameters after the existing ones in insertion order", async () => {
    await assert(
      property(base, dictionary(text, text), (url, parameters) => {
        expect([...new URL(buildUrl(url, parameters)).searchParams]).toEqual([
          ...new URL(url).searchParams,
          ...Object.entries(parameters),
        ]);
      }),
    );
  });

  it("changes nothing but the query", async () => {
    await assert(
      property(base, dictionary(text, text), (url, parameters) => {
        const built = new URL(buildUrl(url, parameters));
        const original = new URL(url);
        expect(built.origin).toBe(original.origin);
        expect(built.pathname).toBe(original.pathname);
        expect(built.hash).toBe(original.hash);
      }),
    );
  });

  it("returns the normalized base without parameters", async () => {
    await assert(
      property(base, (url) => {
        expect(buildUrl(url)).toBe(new URL(url).href);
        expect(buildUrl(url, {})).toBe(new URL(url).href);
      }),
    );
  });

  it("gives the same URL when the parameters are added one call at a time", async () => {
    await assert(
      property(base, dictionary(text, text), (url, parameters) => {
        let result = url;
        for (const [key, value] of Object.entries(parameters)) {
          result = buildUrl(result, Object.fromEntries([[key, value]]));
        }
        expect(buildUrl(result)).toBe(buildUrl(url, parameters));
      }),
    );
  });
});
