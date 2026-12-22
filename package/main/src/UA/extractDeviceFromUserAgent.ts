import type { SimplifiedUserAgentInfoDevice } from "$/ua/simplifiedUserAgentInfoDevice";

// "Cubot" is a phone brand.
const BOT_PATTERN = /(?<!\bcu)bot|crawler|crawling|spider/i;
const PHONE_PATTERN = /iphone|ipod|webos|blackberry|iemobile|opera mini/i;
const ANDROID_PATTERN = /android/i;
const MOBILE_PATTERN = /mobile/i;
const TABLET_PATTERN = /ipad|android(?!.*mobile)/i;
const DESKTOP_PATTERN = /windows|macintosh|linux/i;

/**
Extracts device type information from a User-Agent string

@param ua - The User-Agent string to analyze
@returns The detected device type ("bot", "mobile", "tablet", "desktop", or "other")

@example
```ts
const device = extractDeviceFromUserAgent(navigator.userAgent);
// device: "desktop"
```
*/
export const extractDeviceFromUserAgent = (
  ua: string,
): SimplifiedUserAgentInfoDevice => {
  if (BOT_PATTERN.test(ua)) {
    return "bot";
  }

  if (PHONE_PATTERN.test(ua)) {
    return "mobile";
  }

  if (ANDROID_PATTERN.test(ua)) {
    return MOBILE_PATTERN.test(ua) ? "mobile" : "tablet";
  }

  if (TABLET_PATTERN.test(ua)) {
    return "tablet";
  }

  return DESKTOP_PATTERN.test(ua) ? "desktop" : "other";
};
