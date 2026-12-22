import {
  anything,
  array,
  assert,
  dictionary,
  map,
  property,
  set,
  string,
  tuple,
  uniqueArray,
} from "fast-check";

import { isNotEmpty } from "@/Validate/isNotEmpty";

describe("isNotEmpty properties", () => {
  it("is true exactly when the object was built from some entry", async () => {
    await assert(
      property(uniqueArray(tuple(string(), anything())), (entries) => {
        expect(isNotEmpty(Object.fromEntries(entries))).toBe(
          entries.length > 0,
        );
      }),
      { examples: [[[]], [[["__proto__", undefined]]]] },
    );
  });

  it("is true exactly for arrays with elements", async () => {
    await assert(
      property(array(anything()), (values) => {
        expect(isNotEmpty(values)).toBe(values.length > 0);
      }),
    );
  });

  it("ignores inherited properties", async () => {
    await assert(
      property(
        dictionary(string(), anything()),
        string().filter((key) => key !== "__proto__"),
        (prototype, key) => {
          const object: Record<string, unknown> = Object.create(prototype);
          expect(isNotEmpty(object)).toBe(false);
          Object.defineProperty(object, key, { enumerable: true, value: 1 });
          expect(isNotEmpty(object)).toBe(true);
        },
      ),
    );
  });

  it("is false for maps and sets, whose content is not a key", async () => {
    await assert(
      property(map(string(), anything()), set(anything()), (first, second) => {
        expect(isNotEmpty(first)).toBe(false);
        expect(isNotEmpty(second)).toBe(false);
      }),
    );
  });
});
