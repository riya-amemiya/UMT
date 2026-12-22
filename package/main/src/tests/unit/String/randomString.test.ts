import { randomString } from "@/String/randomString";

describe("randomString", () => {
  it("should generate random string with default characters and length", () => {
    const str = randomString();
    expect(str).toHaveLength(8);
    expect(str).toMatch(/^[0-9A-Za-z]{8}$/);
  });

  it("should generate random string using custom character set", () => {
    const chars = "abc123";
    const str = randomString(10, chars);
    expect(str).toHaveLength(10);
    expect(str).toMatch(/^[abc123]{10}$/);
  });

  it("should generate random string with specified length", () => {
    const size = 20;
    const str = randomString(size, undefined);
    expect(str).toHaveLength(size);
  });

  it("should generate different strings on subsequent calls", () => {
    const str1 = randomString();
    const str2 = randomString();
    expect(str1).not.toBe(str2);
  });

  it("should handle large size requests", () => {
    // 20000 * 4 bytes = 80000 bytes > 65536 bytes limit
    const size = 20_000;
    const str = randomString(size);
    expect(str).toHaveLength(size);
  });

  it("should request at most 65536 random bytes at once", () => {
    const spy = vi.spyOn(globalThis.crypto, "getRandomValues");
    try {
      randomString(20_000, "ab");
      const lengths = spy.mock.calls.map(([buffer]) => buffer?.byteLength);
      expect(lengths).toEqual([65_536, 65_536]);
    } finally {
      spy.mockRestore();
    }
  });

  it("should return empty string if char set is empty", () => {
    const str = randomString(10, "");
    expect(str).toBe("");
  });

  it("should drop the fraction of the size", () => {
    expect(randomString(2.5)).toHaveLength(2);
    expect(randomString(0.5)).toBe("");
    expect(randomString(-0.5)).toBe("");
  });
});
