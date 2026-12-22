import { assert, integer, nat, property, uint8Array } from "fast-check";

import { uuidv7 } from "@/Math/uuidv7";

const timestamp = nat(2 ** 48 - 1);
const randomBytes = uint8Array({ minLength: 16, maxLength: 16 });

const mockSources = (milliseconds: number, bytes: Uint8Array) => {
  vi.spyOn(Date, "now").mockReturnValue(milliseconds);
  vi.spyOn(globalThis.crypto, "getRandomValues").mockImplementation(
    <T extends ArrayBufferView | null>(target: T): T => {
      (target as unknown as Uint8Array).set(bytes);
      return target;
    },
  );
};

describe("uuidv7 properties", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts with the 48-bit timestamp in milliseconds", async () => {
    await assert(
      property(timestamp, randomBytes, (milliseconds, bytes) => {
        mockSources(milliseconds, bytes);
        expect(
          Number.parseInt(uuidv7().replaceAll("-", "").slice(0, 12), 16),
        ).toBe(milliseconds);
      }),
    );
  });

  it("has the version 7 layout for any random bytes", async () => {
    await assert(
      property(timestamp, randomBytes, (milliseconds, bytes) => {
        mockSources(milliseconds, bytes);
        expect(uuidv7()).toMatch(
          /^[\da-f]{8}-[\da-f]{4}-7[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/,
        );
      }),
    );
  });

  it("carries the 74 random bits unchanged", async () => {
    await assert(
      property(timestamp, randomBytes, (milliseconds, bytes) => {
        mockSources(milliseconds, bytes);
        const digits = uuidv7().replaceAll("-", "");
        const octets = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((index) =>
          Number.parseInt(digits.slice(index * 2, index * 2 + 2), 16),
        );
        expect(octets[0] % 16).toBe(bytes[6] % 16);
        expect(octets[1]).toBe(bytes[7]);
        expect(octets[2] % 64).toBe(bytes[8] % 64);
        expect(octets.slice(3)).toEqual([...bytes.slice(9)]);
      }),
    );
  });

  it("sorts by creation time as text", async () => {
    await assert(
      property(
        nat(2 ** 47),
        integer({ min: 1, max: 2 ** 46 }),
        randomBytes,
        randomBytes,
        (milliseconds, elapsed, firstBytes, secondBytes) => {
          mockSources(milliseconds, firstBytes);
          const earlier = uuidv7();
          mockSources(milliseconds + elapsed, secondBytes);
          expect(earlier < uuidv7()).toBe(true);
        },
      ),
    );
  });
});
