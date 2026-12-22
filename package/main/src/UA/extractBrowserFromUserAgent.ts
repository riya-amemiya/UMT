import type { SimplifiedUserAgentInfoBrowser } from "$/ua/simplifiedUserAgentInfoBrowser";

// Edge puts a version after its token ("Edg/", "EdgA/", "EdgiOS/", "Edge/"),
// unlike device names such as "motorola edge 30".
const EDGE_PATTERN = /\bedg[a-z]*\//i;
const INTERNET_EXPLORER_PATTERN = /msie|trident/i;
const FIREFOX_PATTERN = /firefox|fxios/i;
const OPERA_PATTERN = /opr\//i;
const CHROME_PATTERN = /chrome|crios/i;
const SAFARI_PATTERN = /safari/i;

/**
Extracts browser information from a User-Agent string

@param ua - The User-Agent string to analyze
@returns The detected browser type ("edge", "chrome", "firefox", "safari", "ie", or "other")

@example
```ts
const browser = extractBrowserFromUserAgent(navigator.userAgent);
// browser: "chrome"
```
*/
export const extractBrowserFromUserAgent = (
  ua: string,
): SimplifiedUserAgentInfoBrowser => {
  if (EDGE_PATTERN.test(ua)) {
    return "edge";
  }
  if (INTERNET_EXPLORER_PATTERN.test(ua)) {
    return "ie";
  }
  if (FIREFOX_PATTERN.test(ua)) {
    return "firefox";
  }
  // Opera uses Chromium, so check for OPR before Chrome
  if (OPERA_PATTERN.test(ua)) {
    return "other";
  }
  if (CHROME_PATTERN.test(ua)) {
    return "chrome";
  }
  // Safari check should be last as Chrome/Firefox on iOS also include Safari in UA
  return SAFARI_PATTERN.test(ua) ? "safari" : "other";
};
