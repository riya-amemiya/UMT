import { words } from "@/String/words";

describe("words", () => {
  it("splits camelCase", () => {
    expect(words("helloWorld")).toEqual(["hello", "World"]);
  });

  it("splits acronym followed by word", () => {
    expect(words("XMLHttpRequest")).toEqual(["XML", "Http", "Request"]);
  });

  it("keeps digits in words and splits before an uppercase letter", () => {
    expect(words("a1B2c")).toEqual(["a1", "B2c"]);
  });

  it("splits on dashes and underscores", () => {
    expect(words("foo-bar_baz")).toEqual(["foo", "bar", "baz"]);
  });

  it("splits on whitespace", () => {
    expect(words("hello world")).toEqual(["hello", "world"]);
  });

  it("keeps combining marks with the letter or number before them", () => {
    expect(words("cafe\u0301 au lait")).toEqual(["cafe\u0301", "au", "lait"]);
    expect(words("\u30AB\u3099\u30B9")).toEqual(["\u30AB\u3099\u30B9"]);
    expect(words("2\u0301x")).toEqual(["2\u0301x"]);
  });

  it("splits case boundaries around combining marks", () => {
    expect(words("cafe\u0301Bar")).toEqual(["cafe\u0301", "Bar"]);
    expect(words("e\u0301\u0323E\u0301t")).toEqual([
      "e\u0301\u0323",
      "E\u0301t",
    ]);
    expect(words("XE\u0301\u0323E\u0301\u0323te\u0301")).toEqual([
      "XE\u0301\u0323",
      "E\u0301\u0323te\u0301",
    ]);
  });

  it("drops combining marks without a letter or number before them", () => {
    expect(words("-\u0301a \u2764\uFE0F b")).toEqual(["a", "b"]);
  });

  it("returns empty for empty string", () => {
    expect(words("")).toEqual([]);
  });

  it("uses a custom pattern when provided", () => {
    expect(words("a1 b2 c3", /[a-z]\d/g)).toEqual(["a1", "b2", "c3"]);
  });

  it("returns empty array when custom pattern matches nothing", () => {
    expect(words("hello", /\d+/g)).toEqual([]);
  });
});
