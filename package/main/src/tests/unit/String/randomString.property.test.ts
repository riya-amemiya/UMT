import {
  array,
  assert,
  constantFrom,
  integer,
  nat,
  property,
  string,
} from "fast-check";

import { randomString } from "@/String/randomString";

// Characters are picked by UTF-16 code unit, so each one is a single unit.
const alphabet = string({
  minLength: 1,
  unit: constantFrom("a", "Z", "7", "-", "é", "あ", "漢"),
});

const mockRandomValues = (values: number[]) => {
  let position = 0;
  vi.spyOn(globalThis.crypto, "getRandomValues").mockImplementation(
    <T extends ArrayBufferView | null>(target: T): T => {
      const buffer = target as unknown as Uint32Array;
      for (let index = 0; index < buffer.length; index++) {
        buffer[index] = values[position % values.length];
        position++;
      }
      return target;
    },
  );
};

describe("randomString properties", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("has the requested length and uses only the given characters", async () => {
    await assert(
      property(nat(200), alphabet, (size, chars) => {
        const result = randomString(size, chars);
        expect(result).toHaveLength(size);
        for (let index = 0; index < size; index++) {
          expect(chars).toContain(result[index]);
        }
      }),
    );
  });

  it("uses ASCII alphanumerics by default", async () => {
    await assert(
      property(nat(200), (size) => {
        expect(randomString(size)).toMatch(/^[\dA-Za-z]*$/);
        expect(randomString(size)).toHaveLength(size);
      }),
    );
  });

  it("maps the random source to characters by the remainder", async () => {
    await assert(
      property(
        alphabet,
        array(nat(), { minLength: 1 }),
        nat(1000),
        (chars, picks, multiple) => {
          const indices = picks.map((pick) => pick % chars.length);
          mockRandomValues(
            indices.map((index) => index + multiple * chars.length),
          );
          expect(randomString(indices.length, chars)).toBe(
            indices.map((index) => chars[index]).join(""),
          );
        },
      ),
    );
  });

  it("skips random values above the last full multiple of the alphabet size", async () => {
    await assert(
      property(
        integer({ max: 1000, min: 1 }).filter((size) => 2 ** 32 % size > 0),
        nat(),
        (size, seed) => {
          const remainder = 2 ** 32 % size;
          const chars = String.fromCodePoint(
            ...Array.from({ length: size }, (_, index) => 0x40_00 + index),
          );
          mockRandomValues([
            2 ** 32 - 1 - (seed % remainder),
            2 ** 32 - 1 - remainder,
          ]);
          expect(randomString(3, chars)).toBe(chars[size - 1].repeat(3));
        },
      ),
    );
  });

  it("returns an empty string for an empty alphabet", async () => {
    await assert(
      property(nat(), (size) => {
        expect(randomString(size, "")).toBe("");
      }),
    );
  });
});
