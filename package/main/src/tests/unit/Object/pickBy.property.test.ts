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

describe("pickBy properties", () => {
  it("keeps the entries that the predicate accepts, in order", async () => {
    await assert(
      property(dictionaryArbitrary, predicateArbitrary, (object, predicate) => {
        expect(Object.entries(pickBy(object, predicate))).toEqual(
          Object.entries(object).filter(([key, value]) =>
            predicate(value, key),
          ),
        );
      }),
    );
  });

  it("splits the entries with omitBy", async () => {
    await assert(
      property(dictionaryArbitrary, predicateArbitrary, (object, predicate) => {
        const picked = pickBy(object, predicate);
        const omitted = omitBy(object, predicate);
        expect({ ...picked, ...omitted }).toEqual({ ...object });
        expect(Object.keys(picked).length + Object.keys(omitted).length).toBe(
          Object.keys(object).length,
        );
      }),
    );
  });

  it("is idempotent and does not change the input", async () => {
    await assert(
      property(dictionaryArbitrary, predicateArbitrary, (object, predicate) => {
        const before = Object.entries(object);
        const picked = pickBy(object, predicate);
        expect(Object.entries(pickBy(picked, predicate))).toEqual(
          Object.entries(picked),
        );
        expect(Object.entries(object)).toEqual(before);
      }),
    );
  });
});
