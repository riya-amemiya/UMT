import {
  array,
  assert,
  constantFrom,
  dictionary,
  letrec,
  object as objectArbitrary,
  oneof,
  property,
} from "fast-check";

import { getObjectsCommon } from "@/Object/getObjectsCommon";

const { tree } = letrec<{ tree: Record<string, unknown> }>((tie) => ({
  tree: dictionary(
    constantFrom("a", "b", "c", "constructor", "toString"),
    oneof(
      { maxDepth: 3 },
      constantFrom<unknown>(0, 1, "", "1", null, undefined, false),
      tie("tree"),
    ),
    { maxKeys: 4 },
  ),
}));

const leaves = (value: unknown, path: string[] = []): string[] =>
  value !== null && typeof value === "object"
    ? Object.entries(value).flatMap(([key, child]) =>
        leaves(child, [...path, key]),
      )
    : [`${JSON.stringify(path)} ${typeof value} ${String(value)}`];

describe("getObjectsCommon properties", () => {
  it("keeps exactly the nested pairs that every object has", async () => {
    await assert(
      property(
        tree,
        array(tree, { minLength: 1, maxLength: 3 }),
        (first, others) => {
          const shared = others.map((other) => new Set(leaves(other)));
          expect(leaves(getObjectsCommon(first, ...others))).toEqual(
            leaves(first).filter((leaf) =>
              shared.every((pairs) => pairs.has(leaf)),
            ),
          );
        },
      ),
    );
  });

  it("does not depend on the order of the objects", async () => {
    await assert(
      property(tree, tree, tree, (first, second, third) => {
        const common = getObjectsCommon(first, second, third);
        expect(getObjectsCommon(third, first, second)).toEqual(common);
        expect(getObjectsCommon(second, first, third)).toEqual(common);
      }),
    );
  });

  it("omits nested objects that share nothing", async () => {
    await assert(
      property(tree, tree, (first, second) => {
        const common = getObjectsCommon(first, second);
        expect(getObjectsCommon(common, common)).toEqual(common);
        expect(getObjectsCommon({ nested: first }, { nested: second })).toEqual(
          Object.keys(common).length > 0 ? { nested: common } : {},
        );
      }),
    );
  });

  it("returns a shallow copy for a single object", async () => {
    await assert(
      property(tree, (object) => {
        const copy = getObjectsCommon(object);
        expect(copy).not.toBe(object);
        expect(Object.entries(copy)).toEqual(Object.entries(object));
      }),
    );
  });

  it("never changes Object.prototype for unsanitized keys", async () => {
    await assert(
      property(
        objectArbitrary({
          key: constantFrom("__proto__", "constructor", "prototype", "a"),
        }),
        (payload) => {
          const before = Reflect.ownKeys(Object.prototype);
          const common = getObjectsCommon(payload, structuredClone(payload));
          expect(Reflect.ownKeys(Object.prototype)).toEqual(before);
          expect(Object.hasOwn(common, "__proto__")).toBe(false);
        },
      ),
    );
  });
});
