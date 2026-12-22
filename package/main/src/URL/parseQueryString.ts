const HIERARCHICAL_URL_PATTERN = /^\s*[a-z][\d+.a-z-]*:\/\//i;
// mailto:, tel: and similar. "time:start=why?" is a raw query string, so "?" has
// to come before any "=" or "&". URL rejects http:, ws: and ftp: without a host.
const OPAQUE_URL_PATTERN =
  /^\s*(?!https?:|wss?:|ftp:)[a-z][\d+.a-z-]*:[^#&=?]*\?/i;

/**
Parses a query string into a key-value record.

Accepts either a full URL or a raw query string
(with or without leading "?").

@param query - The query string or URL to parse
@returns A record of key-value pairs from the query string

@remarks
**Prototype pollution warning:** This function does not filter out
prototype-polluting keys (`__proto__`, `constructor`, `prototype`).
If processing user-controlled input, sanitize the result with
`removePrototype` after calling this function.

@example
```typescript
parseQueryString("?page=1&q=search");
// { page: "1", q: "search" }

parseQueryString("foo=bar&baz=qux");
// { foo: "bar", baz: "qux" }

parseQueryString("https://example.com?a=1&b=2");
// { a: "1", b: "2" }

parseQueryString("mailto:a@example.com?subject=Hi");
// { subject: "Hi" }
```
*/
export const parseQueryString = (query: string): Record<string, string> => {
  const isUrl =
    HIERARCHICAL_URL_PATTERN.test(query) || OPAQUE_URL_PATTERN.test(query);
  const searchString = isUrl ? new URL(query).search : query;

  const parameters = new URLSearchParams(searchString);
  const result: Record<string, string> = Object.fromEntries(parameters);
  return result;
};
