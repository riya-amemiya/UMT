import {
  array,
  assert,
  constantFrom,
  mixedCase,
  nat,
  property,
  string as stringArbitrary,
} from "fast-check";

import { extractOsFromUserAgent } from "@/UA/extractOsFromUserAgent";

const version = array(nat({ max: 9999 }), { minLength: 1, maxLength: 4 });
const browser = constantFrom(
  "Chrome/100.0.0.0 Safari/537.36",
  "CriOS/100.0.0.0 Mobile/15E148 Safari/604.1",
  "Version/17.0 Mobile/15E148 Safari/604.1",
  "Gecko/20100101 Firefox/120.0",
  "Chrome/100.0.0.0 Safari/537.36 Edg/100.0.0.0",
);

describe("extractOsFromUserAgent properties", () => {
  it("names the platform in any version and any browser", async () => {
    await assert(
      property(
        constantFrom(
          ["iPhone; CPU iPhone OS ", " like Mac OS X", "ios"],
          ["iPad; CPU OS ", " like Mac OS X", "ios"],
          ["iPod touch; CPU iPhone OS ", " like Mac OS X", "ios"],
          ["Linux; Android ", "; Pixel 8", "android"],
          ["Macintosh; Intel Mac OS X ", "", "macos"],
          ["Windows NT ", "; Win64; x64", "windows"],
          ["X11; Ubuntu; Linux x86_64; rv:", "", "linux"],
        ),
        version,
        browser,
        ([before, after, os], numbers, product) => {
          expect(
            extractOsFromUserAgent(
              `Mozilla/5.0 (${before}${numbers.join("_")}${after}) ${product}`,
            ),
          ).toBe(os);
        },
      ),
    );
  });

  it("ignores letter case", async () => {
    await assert(
      property(
        mixedCase(
          constantFrom(
            "iPhone",
            "iPad",
            "Android",
            "Mac OS X",
            "Windows",
            "Win32",
            "Linux",
          ),
        ),
        (text) => {
          expect(extractOsFromUserAgent(text)).toBe(
            extractOsFromUserAgent(text.toLowerCase()),
          );
        },
      ),
    );
  });

  it("returns other for text without a platform name", async () => {
    await assert(
      property(
        stringArbitrary({ unit: constantFrom(..."0123456789 ./;()_-") }),
        browser,
        (text, product) => {
          expect(extractOsFromUserAgent(`${text} ${product}`)).toBe("other");
        },
      ),
    );
  });
});
