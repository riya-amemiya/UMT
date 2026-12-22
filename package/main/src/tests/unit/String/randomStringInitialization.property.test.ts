import { array, assert, constantFrom, nat, property, string } from "fast-check";

import { randomString } from "@/String/randomString";
import { randomStringInitialization } from "@/String/randomStringInitialization";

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

describe("randomStringInitialization properties", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps its alphabet over calls with different sizes", async () => {
    await assert(
      property(alphabet, array(nat(50)), (chars, sizes) => {
        const generate = randomStringInitialization(chars);
        for (const size of sizes) {
          const result = generate(size);
          expect(result).toHaveLength(size);
          expect(
            Array.from({ length: size }, (_, index) => result[index]).every(
              (char) => chars.includes(char),
            ),
          ).toBe(true);
        }
      }),
    );
  });

  it("draws the same string as randomString from the same random source", async () => {
    await assert(
      property(
        alphabet,
        nat(50),
        array(nat(), { minLength: 1 }),
        (chars, size, values) => {
          mockRandomValues(values);
          const expected = randomString(size, chars);
          mockRandomValues(values);
          expect(randomStringInitialization(chars)(size)).toBe(expected);
        },
      ),
    );
  });

  it("uses ASCII alphanumerics by default", async () => {
    await assert(
      property(nat(200), (size) => {
        expect(randomStringInitialization()(size)).toMatch(/^[\dA-Za-z]*$/);
      }),
    );
  });
});
