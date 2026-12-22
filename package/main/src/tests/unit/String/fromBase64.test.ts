import { toBase64 } from "@/String";
import { fromBase64 } from "@/String/fromBase64";

describe("fromBase64", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should convert Base64 to normal string", () => {
    expect(fromBase64("dGVzdA==")).toBe("test");
    expect(fromBase64(toBase64("test"))).toBe("test");
  });

  it("should convert empty Base64 string", () => {
    expect(fromBase64("")).toBe("");
  });

  it("should convert Base64 string containing special characters", () => {
    expect(fromBase64("QCMl")).toBe("@#%");
    expect(fromBase64(toBase64("@#%"))).toBe("@#%");
  });

  it("should convert Base64 string containing Japanese characters", () => {
    expect(fromBase64("44GC44GE44GG44GI44GK")).toBe("あいうえお");
    expect(fromBase64(toBase64("あいうえお"))).toBe("あいうえお");
  });

  it("should convert Base64 string containing emojis", () => {
    expect(fromBase64(toBase64("🌊🌍🌎"))).toBe("🌊🌍🌎");
  });

  it("should handle different Base64 padding patterns", () => {
    expect(fromBase64("YQ==")).toBe("a"); // 2 padding chars
    expect(fromBase64("YWE=")).toBe("aa"); // 1 padding char
    expect(fromBase64("YWFh")).toBe("aaa"); // no padding
  });

  it("should convert a longer ASCII string", () => {
    const input = "The quick brown fox jumps over the lazy dog";
    expect(fromBase64(toBase64(input))).toBe(input);
    expect(fromBase64("SGVsbG8gV29ybGQ=")).toBe("Hello World");
  });

  it("should round-trip mixed ASCII, CJK, and emoji", () => {
    const input = "Hello 世界 🌊 A".repeat(16);
    expect(fromBase64(toBase64(input))).toBe(input);
  });

  it("should not decode an empty string", () => {
    const spy = vi.spyOn(globalThis, "atob");
    fromBase64("");
    expect(spy).not.toHaveBeenCalled();
  });

  it("should keep a leading byte order mark", () => {
    expect(fromBase64("77u/YQ==")).toBe("\uFEFFa");
  });
});
