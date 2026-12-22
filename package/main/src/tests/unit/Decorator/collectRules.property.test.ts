import {
  array,
  assert,
  constantFrom,
  property,
  string as stringArbitrary,
  uniqueArray,
} from "fast-check";

import { addFieldRule } from "@/Decorator/addFieldRule";
import { collectRules } from "@/Decorator/collectRules";
import { getFieldMeta } from "@/Decorator/getFieldMeta";

// One list of field names per class, ordered from the base class down.
const hierarchy = array(
  uniqueArray(constantFrom("a", "b", "c", "__proto__", "constructor")),
  { minLength: 1, maxLength: 5 },
);
const createPrototypes = (levels: string[][], root: object | null) => {
  const prototypes: { prototype: object; keys: string[] }[] = [];
  let parent = root;
  for (const keys of levels) {
    const prototype = Object.create(parent) as object;
    for (const key of keys) {
      addFieldRule(prototype, key, { validate: () => true, message: key });
    }
    prototypes.push({ prototype, keys });
    parent = prototype;
  }
  return prototypes;
};

describe("collectRules properties", () => {
  it("returns for each field the metadata of the most derived class", async () => {
    await assert(
      property(
        hierarchy,
        constantFrom(null, Object.prototype),
        (levels, root) => {
          const prototypes = createPrototypes(levels, root);
          const collected = collectRules(
            Object.create(
              prototypes[prototypes.length - 1].prototype,
            ) as object,
          );
          expect(new Set(collected.keys())).toEqual(new Set(levels.flat()));
          for (const [key, meta] of collected) {
            const owner = prototypes.findLast(({ keys }) =>
              keys.includes(String(key)),
            );
            expect(owner && getFieldMeta(owner.prototype, key)).toBe(meta);
          }
        },
      ),
    );
  });

  it("lists fields in declaration order, base classes first", async () => {
    await assert(
      property(hierarchy, (levels) => {
        const prototypes = createPrototypes(levels, Object.prototype);
        expect([
          ...collectRules(
            Object.create(
              prototypes[prototypes.length - 1].prototype,
            ) as object,
          ).keys(),
        ]).toEqual([...new Set(levels.flat())]);
      }),
    );
  });

  it("is empty for objects whose classes declare no rule", async () => {
    await assert(
      property(stringArbitrary(), (key) => {
        class Undecorated {}
        const instance = new Undecorated();
        addFieldRule(instance, key, { validate: () => true, message: key });
        expect(collectRules(instance).size).toBe(0);
        expect(collectRules({}).size).toBe(0);
        expect(collectRules(Object.create(null) as object).size).toBe(0);
      }),
    );
  });
});
