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
import { getObjectsDiff } from "@/Object/getObjectsDiff";

const key = constantFrom<string>("a", "b", "c", "constructor", "toString");
const scalar = constantFrom<unknown>(0, 1, 2, "", "1", null, undefined, false);
const { tree } = letrec<{ tree: Record<string, unknown> }>((tie) => ({
  tree: dictionary(key, oneof({ maxDepth: 3 }, scalar, tie("tree")), {
    maxKeys: 4,
  }),
}));

const leaves = (value: unknown, path: string[] = []): string[] =>
  value !== null && typeof value === "object"
    ? Object.entries(value).flatMap(([name, child]) =>
        leaves(child, [...path, name]),
      )
    : [`${JSON.stringify(path)} ${typeof value} ${String(value)}`];

describe("getObjectsDiff properties", () => {
  it("keeps for each key the last value that only one object has", async () => {
    await assert(
      property(
        array(dictionary(key, scalar, { maxKeys: 4 }), {
          minLength: 2,
          maxLength: 5,
        }),
        ([first, ...others]) => {
          const objects = [first, ...others];
          const expected = new Map<string, unknown>();
          for (const [name, value] of objects.flatMap((object) =>
            Object.entries(object),
          )) {
            const owners = objects.filter(
              (object) => Object.hasOwn(object, name) && object[name] === value,
            );
            if (owners.length === 1) {
              expected.set(name, value);
            }
          }
          expect(
            new Map(Object.entries(getObjectsDiff(first, ...others))),
          ).toEqual(expected);
        },
      ),
    );
  });

  it("recurses into a key whose values are all plain objects", async () => {
    await assert(
      property(tree, tree, tree, (first, second, third) => {
        const inner = getObjectsDiff(first, second, third);
        expect(
          getObjectsDiff(
            { nested: first },
            { nested: second },
            { nested: third },
          ),
        ).toEqual(Object.keys(inner).length > 0 ? { nested: inner } : {});
      }),
    );
  });

  it("is empty when an object is compared with itself", async () => {
    await assert(
      property(objectArbitrary(), (object) => {
        expect(Object.keys(getObjectsDiff(object, object))).toEqual([]);
      }),
    );
  });

  it("shares no nested pair with getObjectsCommon", async () => {
    await assert(
      property(tree, tree, (first, second) => {
        const common = new Set(leaves(getObjectsCommon(first, second)));
        expect(
          leaves(getObjectsDiff(first, second)).filter((leaf) =>
            common.has(leaf),
          ),
        ).toEqual([]);
      }),
    );
  });

  it("returns a shallow copy for a single object", async () => {
    await assert(
      property(tree, (object) => {
        const copy = getObjectsDiff(object);
        expect(copy).not.toBe(object);
        expect(Object.entries(copy)).toEqual(Object.entries(object));
      }),
    );
  });

  it("never changes Object.prototype for unsanitized keys", async () => {
    const payload = objectArbitrary({
      key: constantFrom("__proto__", "constructor", "prototype", "a"),
    });
    await assert(
      property(payload, payload, (first, second) => {
        const before = Reflect.ownKeys(Object.prototype);
        const difference = getObjectsDiff(first, second);
        expect(Reflect.ownKeys(Object.prototype)).toEqual(before);
        expect(Object.hasOwn(difference, "__proto__")).toBe(false);
      }),
    );
  });
});
