import {
  anything,
  array,
  assert,
  constantFrom,
  nat,
  object as objectArbitrary,
  property,
  string,
} from "fast-check";

import { get } from "@/Object/get";
import { has } from "@/Object/has";

const segment = constantFrom("a", "b", "", "0", "constructor", "length");

describe("has properties", () => {
  it("finds every prefix of an existing path, whatever the value is", async () => {
    await assert(
      property(
        string(),
        array(string(), { maxLength: 4 }),
        anything(),
        nat(5),
        (first, rest, value, length) => {
          const object = {
            [first]: rest.reduceRight(
              (inner, key) => ({ [key]: inner }),
              value,
            ),
          };
          expect(has(object, [first, ...rest].slice(0, length))).toBe(true);
        },
      ),
    );
  });

  it("extends a path only by an own key of the value at that path", async () => {
    await assert(
      property(
        objectArbitrary({ key: segment, maxDepth: 3 }),
        array(segment, { maxLength: 3 }),
        segment,
        (object, path, key) => {
          const parent = get<object>(object, path);
          expect(has(object, [...path, key])).toBe(
            has(object, path) && parent != null && Object.hasOwn(parent, key),
          );
        },
      ),
    );
  });

  it("reads a dotted string like the array of its segments", async () => {
    await assert(
      property(
        objectArbitrary({ key: segment, maxDepth: 3 }),
        array(segment, { minLength: 1, maxLength: 4 }),
        (object, path) => {
          expect(has(object, path.join("."))).toBe(has(object, path));
        },
      ),
    );
  });

  it("does not report the inherited members of Object.prototype", async () => {
    await assert(
      property(
        constantFrom(...Object.getOwnPropertyNames(Object.prototype)),
        string().filter((key) => !(key in {})),
        (inherited, key) => {
          expect(has({ [key]: {} }, [inherited])).toBe(false);
          expect(has({ [key]: {} }, [key, inherited])).toBe(false);
        },
      ),
    );
  });
});
