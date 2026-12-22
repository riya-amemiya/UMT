import {
  anything,
  array,
  assert,
  dictionary,
  property,
  string,
} from "fast-check";

import { omit } from "@/Object/omit";
import { pick } from "@/Object/pick";

const dictionaryArbitrary = dictionary(string({ maxLength: 2 }), anything());
const keysArbitrary = array(string({ maxLength: 2 }));

describe("omit properties", () => {
  it("keeps the entries whose key is not listed, in order", async () => {
    await assert(
      property(dictionaryArbitrary, keysArbitrary, (object, keys) => {
        const omitted = [...keys, ...Object.keys(object).slice(0, keys.length)];
        expect(Object.entries(omit(object, ...omitted))).toEqual(
          Object.entries(object).filter(([key]) => !omitted.includes(key)),
        );
      }),
    );
  });

  it("does not change the input and returns a new object", async () => {
    await assert(
      property(dictionaryArbitrary, (object) => {
        const before = Object.entries(object);
        expect(omit(object, ...Object.keys(object))).not.toBe(object);
        expect(omit(object)).not.toBe(object);
        expect(Object.entries(object)).toEqual(before);
      }),
    );
  });

  it("splits the entries with pick", async () => {
    await assert(
      property(
        // pick assigns its keys, so an own __proto__ key is outside its domain.
        dictionary(
          string({ maxLength: 2 }).filter((key) => key !== "__proto__"),
          anything(),
        ),
        keysArbitrary,
        (object, candidates) => {
          const keys = [
            ...candidates,
            ...Object.keys(object).slice(0, 2),
          ].filter((key) => Object.hasOwn(object, key));
          expect({
            ...pick(object, ...keys),
            ...omit(object, ...keys),
          }).toEqual({ ...object });
        },
      ),
    );
  });

  it("removes only the listed symbol properties", async () => {
    await assert(
      property(string(), anything(), (description, value) => {
        const removed = Symbol(description);
        const kept = Symbol(description);
        const result = omit(
          { [removed]: value, [kept]: value, [description]: value },
          removed,
        );
        expect(Reflect.ownKeys(result)).toEqual([description, kept]);
      }),
    );
  });
});
