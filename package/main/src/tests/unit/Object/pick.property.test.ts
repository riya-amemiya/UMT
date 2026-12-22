import {
  anything,
  array,
  assert,
  constantFrom,
  dictionary,
  object as objectArbitrary,
  property,
  shuffledSubarray,
  string,
} from "fast-check";

import { pick } from "@/Object/pick";
import { removePrototype } from "@/Object/removePrototype";

// An own __proto__ key replaces the prototype of the result, as the JSDoc warns.
const key = string().filter((text) => text !== "__proto__");
const objectAndKeys = dictionary(key, anything()).chain((object) =>
  shuffledSubarray(Object.keys(object)).map((keys) => ({ keys, object })),
);

describe("pick properties", () => {
  it("copies exactly the listed properties by reference", async () => {
    await assert(
      property(objectAndKeys, ({ keys, object }) => {
        const result = pick(object, ...keys);
        expect(new Set(Object.keys(result))).toEqual(new Set(keys));
        for (const name of keys) {
          expect(result[name]).toBe(object[name]);
        }
      }),
    );
  });

  it("ignores repeated keys", async () => {
    await assert(
      property(objectAndKeys, ({ keys, object }) => {
        expect(Object.entries(pick(object, ...keys, ...keys))).toEqual(
          Object.entries(pick(object, ...keys)),
        );
      }),
    );
  });

  it("returns an equal copy when every key is listed and does not change the input", async () => {
    await assert(
      property(objectAndKeys, ({ object }) => {
        const before = Object.entries(object);
        const copy = pick(object, ...Object.keys(object));
        expect(copy).not.toBe(object);
        expect(Object.entries(copy)).toEqual(before);
        expect(Object.entries(object)).toEqual(before);
      }),
    );
  });

  it("never changes Object.prototype and picks nothing dangerous from a sanitized object", async () => {
    const dangerous = constantFrom<string>(
      "__proto__",
      "constructor",
      "prototype",
    );
    await assert(
      property(
        objectArbitrary({ key: dangerous }),
        array(dangerous),
        (payload, keys) => {
          const before = Reflect.ownKeys(Object.prototype);
          pick(payload, ...keys);
          expect(Reflect.ownKeys(Object.prototype)).toEqual(before);
          const picked: Record<string, unknown> = pick<
            Record<string, unknown>,
            string
          >(removePrototype(payload), ...keys);
          expect(Object.getPrototypeOf(picked)).toBe(Object.prototype);
          for (const value of Object.values(picked)) {
            expect(value).toBeUndefined();
          }
        },
      ),
    );
  });
});
