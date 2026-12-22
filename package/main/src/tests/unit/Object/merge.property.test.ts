import {
  anything,
  array,
  assert,
  constantFrom,
  dictionary,
  object as objectArbitrary,
  oneof,
  property,
  string,
} from "fast-check";

import { merge } from "@/Object/merge";
import { removePrototype } from "@/Object/removePrototype";

const dictionaryArbitrary = dictionary(
  oneof(
    constantFrom("a", "b", "c"),
    // An own __proto__ key replaces the prototype of the result, as the JSDoc warns.
    string().filter((key) => key !== "__proto__"),
  ),
  anything(),
);

describe("merge properties", () => {
  it("matches Object.assign into an empty object", async () => {
    await assert(
      property(
        dictionaryArbitrary,
        array(dictionaryArbitrary, { maxLength: 4 }),
        (target, sources) => {
          expect(Object.entries(merge(target, ...sources))).toEqual(
            Object.entries(Object.assign({}, target, ...sources)),
          );
        },
      ),
    );
  });

  it("is associative", async () => {
    await assert(
      property(
        dictionaryArbitrary,
        dictionaryArbitrary,
        dictionaryArbitrary,
        (first, second, third) => {
          const expected = Object.entries(merge(first, second, third));
          expect(Object.entries(merge(merge(first, second), third))).toEqual(
            expected,
          );
          expect(Object.entries(merge(first, merge(second, third)))).toEqual(
            expected,
          );
        },
      ),
    );
  });

  it("changes neither the target nor the sources", async () => {
    await assert(
      property(dictionaryArbitrary, dictionaryArbitrary, (target, source) => {
        const before = [Object.entries(target), Object.entries(source)];
        const merged = merge(target, source);
        expect(merged).not.toBe(target);
        expect([Object.entries(target), Object.entries(source)]).toEqual(
          before,
        );
      }),
    );
  });

  it("never changes Object.prototype and keeps sanitized sources clean", async () => {
    const payload = objectArbitrary({
      key: constantFrom("__proto__", "constructor", "prototype", "a"),
    });
    await assert(
      property(payload, payload, (first, second) => {
        const before = Reflect.ownKeys(Object.prototype);
        merge(first, second);
        expect(Reflect.ownKeys(Object.prototype)).toEqual(before);

        const merged = merge(removePrototype(first), removePrototype(second));
        expect(Object.getPrototypeOf(merged)).toBe(Object.prototype);
        expect(Object.keys(merged)).toEqual(
          Object.hasOwn(first, "a") || Object.hasOwn(second, "a") ? ["a"] : [],
        );
      }),
    );
  });
});
