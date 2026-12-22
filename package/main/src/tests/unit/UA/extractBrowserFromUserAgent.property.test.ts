import {
  array,
  assert,
  constantFrom,
  mixedCase,
  nat,
  property,
  string as stringArbitrary,
  tuple,
} from "fast-check";

import { extractBrowserFromUserAgent } from "@/UA/extractBrowserFromUserAgent";

const version = array(nat({ max: 9999 }), { minLength: 1, maxLength: 4 }).map(
  (parts) => parts.join("."),
);
const platform = constantFrom(
  "Windows NT 10.0; Win64; x64",
  "Macintosh; Intel Mac OS X 10_15_7",
  "X11; Linux x86_64",
  "Linux; Android 14; Pixel 8",
  "iPhone; CPU iPhone OS 17_0 like Mac OS X",
  "iPad; CPU OS 17_0 like Mac OS X",
);
const userAgent = tuple(platform, version).map(
  ([system, engine]) =>
    `Mozilla/5.0 (${system}) AppleWebKit/${engine} (KHTML, like Gecko)`,
);

describe("extractBrowserFromUserAgent properties", () => {
  it("names the browser on any platform and in any version", async () => {
    await assert(
      property(
        userAgent,
        version,
        version,
        constantFrom(
          ["Chrome", "Safari", "chrome"],
          ["CriOS", "Mobile/15E148 Safari", "chrome"],
          ["Firefox", "Gecko", "firefox"],
          ["FxiOS", "Mobile/15E148 Safari", "firefox"],
          ["Version", "Safari", "safari"],
          ["Version", "Mobile/15E148 Safari", "safari"],
        ),
        (prefix, major, build, [product, suffix, browser]) => {
          expect(
            extractBrowserFromUserAgent(
              `${prefix} ${product}/${major} ${suffix}/${build}`,
            ),
          ).toBe(browser);
        },
      ),
    );
  });

  it("prefers the brand that a Chromium browser appends to Chrome", async () => {
    await assert(
      property(
        userAgent,
        version,
        version,
        constantFrom(
          ["Edg", "edge"],
          ["Edge", "edge"],
          ["EdgA", "edge"],
          ["EdgiOS", "edge"],
          ["OPR", "other"],
        ),
        (prefix, chromium, build, [brand, browser]) => {
          expect(
            extractBrowserFromUserAgent(
              `${prefix} Chrome/${chromium} Safari/537.36 ${brand}/${build}`,
            ),
          ).toBe(browser);
        },
      ),
    );
  });

  it("recognizes Internet Explorer by MSIE or Trident", async () => {
    await assert(
      property(
        version,
        version,
        constantFrom(
          (major: string, engine: string) =>
            `Mozilla/5.0 (compatible; MSIE ${major}; Windows NT ${engine})`,
          (major: string, engine: string) =>
            `Mozilla/5.0 (Windows NT 6.1; Trident/${engine}; rv:${major}) like Gecko`,
        ),
        (major, engine, format) => {
          expect(extractBrowserFromUserAgent(format(major, engine))).toBe("ie");
        },
      ),
    );
  });

  it("ignores letter case", async () => {
    await assert(
      property(
        mixedCase(
          tuple(
            userAgent,
            constantFrom("Chrome/1 Safari/1", "Firefox/1", "Safari/1", "OPR/1"),
          ).map((parts) => parts.join(" ")),
        ),
        (text) => {
          expect(extractBrowserFromUserAgent(text)).toBe(
            extractBrowserFromUserAgent(text.toLowerCase()),
          );
        },
      ),
    );
  });

  it("returns other for text without a product name", async () => {
    await assert(
      property(
        stringArbitrary({ unit: constantFrom(..."0123456789 ./;()_-") }),
        (text) => {
          expect(extractBrowserFromUserAgent(text)).toBe("other");
        },
      ),
    );
  });

  // Returns "edge" for Chrome on a Motorola Edge phone, because /edg(e)?/
  // matches the device model; "chrome" is expected.
  it.fails("is not misled by an Android device model named edge", async () => {
    await assert(
      property(
        constantFrom("motorola edge 30", "motorola edge 40 pro"),
        version,
        (model, chromium) => {
          expect(
            extractBrowserFromUserAgent(
              `Mozilla/5.0 (Linux; Android 13; ${model}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromium} Mobile Safari/537.36`,
            ),
          ).toBe("chrome");
        },
      ),
      { examples: [["motorola edge 30", "100.0.0.0"]] },
    );
  });
});
