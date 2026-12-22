import {
  assert,
  dictionary,
  integer,
  nat,
  oneof,
  property,
  string,
  uniqueArray,
} from "fast-check";

import { invert } from "@/Object/invert";

// A "__proto__" value cannot become an own key through plain assignment.
const text = string().filter((value) => value !== "__proto__");

describe("invert properties", () => {
  it("restores the object when inverted twice and the values are unique", async () => {
    await assert(
      property(
        uniqueArray(text, { maxLength: 10 }),
        uniqueArray(text, { minLength: 10, maxLength: 10 }),
        (keys, values) => {
          const object = Object.fromEntries(
            keys.map((key, index) => [key, values[index]]),
          );
          expect(invert(invert(object))).toEqual(object);
        },
      ),
    );
  });

  it("maps every value to the last key that holds it", async () => {
    await assert(
      property(
        dictionary(string(), oneof(nat(3), integer(), text)),
        (object) => {
          const inverted = invert<string, string | number>(object);
          const lastKeys = new Map(
            Object.entries(object).map(([key, value]) => [String(value), key]),
          );
          expect(new Map(Object.entries(inverted))).toEqual(lastKeys);
        },
      ),
    );
  });

  it("does not change the input", async () => {
    await assert(
      property(dictionary(string(), text), (object) => {
        const before = Object.entries(object);
        invert(object);
        expect(Object.entries(object)).toEqual(before);
      }),
    );
  });
});
