import {
  anything,
  assert,
  constantFrom,
  dictionary,
  oneof,
  property,
  string,
} from "fast-check";

import { removePrototype } from "@/Object/removePrototype";

const dangerous = ["__proto__", "constructor", "prototype"];
const dictionaryArbitrary = dictionary(
  oneof(constantFrom(...dangerous), string()),
  anything(),
);

describe("removePrototype properties", () => {
  it("keeps exactly the entries whose key is not dangerous, in order and by reference", async () => {
    await assert(
      property(dictionaryArbitrary, (object) => {
        const result: Record<string, unknown> = removePrototype(object);
        expect(Object.keys(result)).toEqual(
          Object.keys(object).filter((key) => !dangerous.includes(key)),
        );
        for (const [key, value] of Object.entries(result)) {
          expect(value).toBe(object[key]);
        }
      }),
    );
  });

  it("returns an object without a prototype", async () => {
    await assert(
      property(dictionaryArbitrary, string(), (object, key) => {
        const result = removePrototype(object);
        expect(Object.getPrototypeOf(result)).toBeNull();
        expect(key in result).toBe(
          Object.hasOwn(object, key) && !dangerous.includes(key),
        );
      }),
    );
  });

  it("is idempotent and does not change the input", async () => {
    await assert(
      property(dictionaryArbitrary, (object) => {
        const before = Object.entries(object);
        const once = removePrototype(object);
        expect(Object.entries(removePrototype(once))).toEqual(
          Object.entries(once),
        );
        expect(Object.entries(object)).toEqual(before);
      }),
    );
  });
});
