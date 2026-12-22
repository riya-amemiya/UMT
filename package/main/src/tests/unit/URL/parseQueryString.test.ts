import { removePrototype } from "@/Object/removePrototype";
import { parseQueryString } from "@/URL/parseQueryString";

describe("parseQueryString", () => {
  it("should parse a query string with leading ?", () => {
    const result = parseQueryString("?page=1&q=search");
    expect(result).toEqual({ page: "1", q: "search" });
  });

  it("should parse a query string without leading ?", () => {
    const result = parseQueryString("foo=bar&baz=qux");
    expect(result).toEqual({ foo: "bar", baz: "qux" });
  });

  it("should parse a full URL", () => {
    const result = parseQueryString("https://example.com?a=1&b=2");
    expect(result).toEqual({ a: "1", b: "2" });
  });

  it("should return empty object for empty string", () => {
    const result = parseQueryString("");
    expect(result).toEqual({});
  });

  it("should return empty object for ? only", () => {
    const result = parseQueryString("?");
    expect(result).toEqual({});
  });

  it("should handle encoded values", () => {
    const result = parseQueryString("?q=hello%20world");
    expect(result).toEqual({ q: "hello world" });
  });

  it("should handle a single parameter", () => {
    const result = parseQueryString("?key=value");
    expect(result).toEqual({ key: "value" });
  });

  it("should handle URL with no query string", () => {
    const result = parseQueryString("https://example.com/path");
    expect(result).toEqual({});
  });

  it("should parse a URL without slashes", () => {
    expect(parseQueryString("mailto:a@b.c?body=https://x.y")).toEqual({
      body: "https://x.y",
    });
    expect(parseQueryString("mailto:a@b.c?subject=Hi&cc=d@e.f#top")).toEqual({
      subject: "Hi",
      cc: "d@e.f",
    });
    expect(parseQueryString("  TEL:+81?x=1")).toEqual({ x: "1" });
    expect(parseQueryString("web+a-1.b:?x=1")).toEqual({ x: "1" });
  });

  it("should keep a colon in the first key of a raw query string", () => {
    expect(parseQueryString("time:start=why?")).toEqual({
      "time:start": "why?",
    });
    expect(parseQueryString("time:start&q=why?")).toEqual({
      "time:start": "",
      q: "why?",
    });
    expect(parseQueryString("xlink:href=https://x.y/?a=1")).toEqual({
      "xlink:href": "https://x.y/?a=1",
    });
    expect(parseQueryString("a:b#c?d=1")).toEqual({ "a:b#c?d": "1" });
    expect(parseQueryString("a b:c?d=1")).toEqual({ "a b:c?d": "1" });
    expect(parseQueryString("?mailto:a?b=1")).toEqual({ "mailto:a?b": "1" });
  });

  it.each(["http", "https", "ws", "wss", "ftp"])(
    "should not throw for %s: without a host",
    (scheme) => {
      expect(parseQueryString(`${scheme}:?a=1`)).toEqual({
        [`${scheme}:?a`]: "1",
      });
    },
  );

  it("should read schemes that only begin like http, ws or ftp as URLs", () => {
    for (const scheme of ["httpx", "httpsx", "wsx", "wssx", "ftps"]) {
      expect(parseQueryString(`${scheme}:?a=1`)).toEqual({ a: "1" });
    }
  });

  it("should not pollute global Object.prototype when query contains __proto__", () => {
    parseQueryString("?__proto__=polluted&safe=value");

    const clean = {} as Record<string, unknown>;
    expect("polluted" in clean).toBe(false);
  });

  it("should sanitize correctly with removePrototype", () => {
    const result = removePrototype(
      parseQueryString(
        "?__proto__=evil&constructor=evil&prototype=evil&ok=good",
      ),
    );

    expect(result).toEqual({ ok: "good" });
    expect(Object.hasOwn(result, "__proto__")).toBe(false);
    expect(Object.hasOwn(result, "constructor")).toBe(false);
    expect(Object.hasOwn(result, "prototype")).toBe(false);
  });
});
