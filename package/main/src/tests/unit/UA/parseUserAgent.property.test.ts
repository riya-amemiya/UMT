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

import { parseUserAgent } from "@/UA/parseUserAgent";

const version = array(nat({ max: 9999 }), { minLength: 1, maxLength: 4 }).map(
  (parts) => parts.join("."),
);
const platform = constantFrom(
  ["Windows NT 10.0; Win64; x64", "windows", "desktop"],
  ["Macintosh; Intel Mac OS X 10_15_7", "macos", "desktop"],
  ["X11; Linux x86_64", "linux", "desktop"],
  ["Linux; Android 14; Pixel 8", "android", "tablet"],
  ["Linux; Android 14; Mobile", "android", "mobile"],
  ["iPhone; CPU iPhone OS 17_0 like Mac OS X", "ios", "mobile"],
  ["iPad; CPU OS 17_0 like Mac OS X", "ios", "tablet"],
);
const browser = constantFrom(
  ["Chrome", "Safari/537.36", "chrome"],
  ["Version", "Safari/605.1.15", "safari"],
  ["Firefox", "", "firefox"],
  ["Edg", "", "edge"],
  ["OPR", "", "other"],
);

describe("parseUserAgent properties", () => {
  it("combines the platform and the browser of an assembled user agent", async () => {
    await assert(
      property(
        platform,
        browser,
        version,
        ([system, os, device], [product, suffix, name], number) => {
          expect(
            parseUserAgent(
              `Mozilla/5.0 (${system}) ${product}/${number} ${suffix}`,
            ),
          ).toEqual({ os, browser: name, device });
        },
      ),
    );
  });

  it("ignores letter case", async () => {
    await assert(
      property(
        mixedCase(
          tuple(platform, browser).map(
            ([[system], [product, suffix]]) =>
              `Mozilla/5.0 (${system}) ${product}/1.0 ${suffix}`,
          ),
        ),
        (text) => {
          expect(parseUserAgent(text)).toEqual(
            parseUserAgent(text.toUpperCase()),
          );
        },
      ),
    );
  });

  it("returns other for every part of text without names", async () => {
    await assert(
      property(
        stringArbitrary({ unit: constantFrom(..."0123456789 ./;()_-") }),
        (text) => {
          expect(parseUserAgent(text)).toEqual({
            os: "other",
            browser: "other",
            device: "other",
          });
        },
      ),
    );
  });
});
