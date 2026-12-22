import {
  array,
  assert,
  constantFrom,
  mixedCase,
  nat,
  property,
  string as stringArbitrary,
} from "fast-check";

import { extractDeviceFromUserAgent } from "@/UA/extractDeviceFromUserAgent";

const version = array(nat({ max: 9999 }), { minLength: 1, maxLength: 4 }).map(
  (parts) => parts.join("."),
);
const product = version.map((number) => `Chrome/${number} Safari/537.36`);
const mobileProduct = version.map(
  (number) => `Chrome/${number} Mobile Safari/537.36`,
);
const model = constantFrom("Pixel 8", "SM-S918B", "SM-X700", "Nexus 7");

describe("extractDeviceFromUserAgent properties", () => {
  it("names the device class of the platform in any browser version", async () => {
    await assert(
      property(
        constantFrom(
          ["iPhone; CPU iPhone OS 17_0 like Mac OS X", "mobile"],
          ["iPod touch; CPU iPhone OS 14_4 like Mac OS X", "mobile"],
          ["BlackBerry; U; BlackBerry 9900; en", "mobile"],
          ["iPad; CPU OS 17_0 like Mac OS X", "tablet"],
        ),
        mobileProduct,
        ([platform, device], browser) => {
          expect(
            extractDeviceFromUserAgent(`Mozilla/5.0 (${platform}) ${browser}`),
          ).toBe(device);
        },
      ),
    );
  });

  it("reports Windows, Macintosh and Linux as desktop", async () => {
    await assert(
      property(
        constantFrom(
          "Windows NT 10.0; Win64; x64",
          "Macintosh; Intel Mac OS X 10_15_7",
          "X11; Linux x86_64",
        ),
        product,
        (platform, browser) => {
          expect(
            extractDeviceFromUserAgent(`Mozilla/5.0 (${platform}) ${browser}`),
          ).toBe("desktop");
        },
      ),
    );
  });

  it("splits Android into phones and tablets by the Mobile token", async () => {
    await assert(
      property(
        version,
        model,
        product,
        mobileProduct,
        (system, name, tabletBrowser, phoneBrowser) => {
          const prefix = `Mozilla/5.0 (Linux; Android ${system}; ${name})`;
          expect(extractDeviceFromUserAgent(`${prefix} ${tabletBrowser}`)).toBe(
            "tablet",
          );
          expect(extractDeviceFromUserAgent(`${prefix} ${phoneBrowser}`)).toBe(
            "mobile",
          );
        },
      ),
    );
  });

  it("reports a crawler as bot whatever device it imitates", async () => {
    await assert(
      property(
        constantFrom(
          "iPhone; CPU iPhone OS 17_0 like Mac OS X",
          "Linux; Android 14; Pixel 8",
          "iPad; CPU OS 17_0 like Mac OS X",
          "Windows NT 10.0; Win64; x64",
        ),
        mobileProduct,
        constantFrom(
          "Googlebot",
          "bingbot",
          "YandexBot",
          "Baiduspider",
          "MyCrawler",
        ),
        version,
        (platform, browser, crawler, number) => {
          expect(
            extractDeviceFromUserAgent(
              `Mozilla/5.0 (${platform}) ${browser} (compatible; ${crawler}/${number})`,
            ),
          ).toBe("bot");
        },
      ),
    );
  });

  it("ignores letter case", async () => {
    await assert(
      property(
        mixedCase(
          constantFrom(
            "Googlebot/2.1",
            "iPhone",
            "iPad",
            "Android Mobile",
            "Android",
            "Windows",
            "Macintosh",
            "Linux",
          ),
        ),
        (text) => {
          expect(extractDeviceFromUserAgent(text)).toBe(
            extractDeviceFromUserAgent(text.toLowerCase()),
          );
        },
      ),
    );
  });

  it("returns other for text without a platform name", async () => {
    await assert(
      property(
        stringArbitrary({ unit: constantFrom(..."0123456789 ./;()_-") }),
        (text) => {
          expect(extractDeviceFromUserAgent(text)).toBe("other");
        },
      ),
    );
  });

  it("is not misled by an Android brand that ends in bot", async () => {
    await assert(
      property(
        constantFrom("CUBOT X30", "CUBOT_X18_Plus", "Cubot"),
        mobileProduct,
        constantFrom(["", "mobile"], [" (compatible; Googlebot/2.1)", "bot"]),
        (name, browser, [suffix, device]) => {
          expect(
            extractDeviceFromUserAgent(
              `Mozilla/5.0 (Linux; Android 10; ${name}) ${browser}${suffix}`,
            ),
          ).toBe(device);
        },
      ),
      {
        examples: [
          [
            "CUBOT X30",
            "Chrome/100.0.0.0 Mobile Safari/537.36",
            ["", "mobile"],
          ],
        ],
      },
    );
  });
});
