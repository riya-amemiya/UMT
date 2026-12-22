import { assert, property, uint8Array, uuid } from "fast-check";

import { randomUUID } from "@/Random/randomUuid";

const randomBytes = uint8Array({ minLength: 16, maxLength: 16 });
const originalCrypto = globalThis.crypto;
const replaceCrypto = (value: object) => {
  Object.defineProperty(globalThis, "crypto", { value, configurable: true });
};
const withoutRandomUUID = (bytes: Uint8Array) => ({
  getRandomValues: (target: Uint8Array) => {
    target.set(bytes);
    return target;
  },
});

describe("randomUUID properties", () => {
  afterEach(() => {
    replaceCrypto(originalCrypto);
  });

  it("returns the value of crypto.randomUUID when it exists", async () => {
    await assert(
      property(uuid({ version: 4 }), (value) => {
        replaceCrypto({ randomUUID: () => value });
        expect(randomUUID()).toBe(value);
      }),
    );
  });

  it("builds a canonical version 4 UUID from any random bytes", async () => {
    await assert(
      property(randomBytes, (bytes) => {
        replaceCrypto(withoutRandomUUID(bytes));
        expect(randomUUID()).toMatch(
          /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/,
        );
      }),
    );
  });

  it("keeps all random bits except the six of version and variant", async () => {
    await assert(
      property(randomBytes, (bytes) => {
        replaceCrypto(withoutRandomUUID(bytes));
        const digits = randomUUID().replaceAll("-", "");
        const expected = Array.from(bytes, (byte) =>
          byte.toString(16).padStart(2, "0"),
        ).join("");
        expect(digits.slice(0, 12)).toBe(expected.slice(0, 12));
        expect(digits.slice(13, 16)).toBe(expected.slice(13, 16));
        expect(digits.slice(17)).toBe(expected.slice(17));
        expect(Number.parseInt(digits[16], 16) % 4).toBe(
          Number.parseInt(expected[16], 16) % 4,
        );
      }),
    );
  });
});
