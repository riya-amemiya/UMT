import {
  anything,
  assert,
  boolean,
  dictionary,
  func,
  property,
  string,
} from "fast-check";

import { omitBy } from "@/Object/omitBy";
import { pickBy } from "@/Object/pickBy";

// An own __proto__ key cannot be copied through plain assignment.
const dictionaryArbitrary = dictionary(
  string().filter((key) => key !== "__proto__"),
  anything(),
);
const predicateArbitrary = func<[unknown, string], boolean>(boolean());

describe("omitBy properties", () => {
  it("keeps the entries that the predicate rejects, in order", async () => {
    await assert(
      property(dictionaryArbitrary, predicateArbitrary, (object, predicate) => {
        expect(Object.entries(omitBy(object, predicate))).toEqual(
          Object.entries(object).filter(
            ([key, value]) => !predicate(value, key),
          ),
        );
      }),
    );
  });

  it("equals pickBy with the negated predicate", async () => {
    await assert(
      property(dictionaryArbitrary, predicateArbitrary, (object, predicate) => {
        expect(Object.entries(omitBy(object, predicate))).toEqual(
          Object.entries(
            pickBy(object, (value, key) => !predicate(value, key)),
          ),
        );
      }),
    );
  });

  it("does not change the input", async () => {
    await assert(
      property(dictionaryArbitrary, predicateArbitrary, (object, predicate) => {
        const before = Object.entries(object);
        expect(omitBy(object, predicate)).not.toBe(object);
        expect(Object.entries(object)).toEqual(before);
      }),
    );
  });
});
