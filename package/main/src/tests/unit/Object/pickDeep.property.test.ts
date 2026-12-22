import {
  array,
  assert,
  constant,
  constantFrom,
  dictionary,
  integer,
  letrec,
  oneof,
  property,
  shuffledSubarray,
  string,
  tuple,
} from "fast-check";

import { pickDeep } from "@/Object/pickDeep";
import { removePrototypeDeep } from "@/Object/removePrototypeDeep";

// Restricted to keys that plain objects do not inherit.
const { tree } = letrec<{ tree: Record<string, unknown> }>((tie) => ({
  tree: dictionary(
    string({ maxLength: 3 }).filter((key) => !(key.includes(".") || key in {})),
    oneof({ maxDepth: 3 }, integer(), constantFrom(null), tie("tree")),
    { maxKeys: 5 },
  ),
}));

const dangerousSegment = constantFrom<string>(
  "__proto__",
  "constructor",
  "prototype",
  "a",
);
// Restricted to plain objects.
const { payload } = letrec<{ payload: Record<string, unknown> }>((tie) => ({
  payload: dictionary(
    dangerousSegment,
    oneof({ maxDepth: 3 }, integer(), tie("payload")),
    { maxKeys: 3 },
  ),
}));

const nodes = (value: unknown, path: string[] = []): [string, unknown][] =>
  value !== null && typeof value === "object"
    ? Object.entries(value).flatMap(([key, child]): [string, unknown][] => [
        [[...path, key].join("."), child],
        ...nodes(child, [...path, key]),
      ])
    : [];

const leaves = (value: unknown): [string, unknown][] =>
  nodes(value).filter(
    ([, child]) => child === null || typeof child !== "object",
  );

const treeAndKeys = tree.chain((object) =>
  tuple(constant(object), shuffledSubarray(nodes(object).map(([key]) => key))),
);

describe("pickDeep properties", () => {
  it("keeps exactly the nested pairs at or below a listed key", async () => {
    await assert(
      property(treeAndKeys, ([object, keys]) => {
        expect(new Map(leaves(pickDeep(object, ...keys)))).toEqual(
          new Map(
            leaves(object).filter(([path]) =>
              keys.some((key) => `${path}.`.startsWith(`${key}.`)),
            ),
          ),
        );
      }),
    );
  });

  it("does not change the input", async () => {
    await assert(
      property(treeAndKeys, ([object, keys]) => {
        const before = JSON.stringify(object);
        pickDeep(object, ...keys);
        expect(JSON.stringify(object)).toBe(before);
      }),
    );
  });

  it("adds no nested pair for a key whose last segment is missing", async () => {
    await assert(
      property(treeAndKeys, ([object, keys]) => {
        expect(
          leaves(pickDeep(object, ...keys.map((key) => `${key}.missing`))),
        ).toEqual([]);
      }),
    );
  });

  it("never changes Object.prototype when the source is sanitized", async () => {
    await assert(
      property(
        payload,
        array(
          array(dangerousSegment, { minLength: 1, maxLength: 4 }).map((path) =>
            path.join("."),
          ),
        ),
        (object, keys) => {
          const before = Reflect.ownKeys(Object.prototype);
          const picked = pickDeep(removePrototypeDeep(object), ...keys);
          expect(Reflect.ownKeys(Object.prototype)).toEqual(before);
          expect(Object.getPrototypeOf(picked)).toBe(Object.prototype);
        },
      ),
    );
  });

  // Returns { a: { c: 1 } } for { a: { c: 1 } } and "a.b.c". The missing segment "b"
  // is skipped, so the value of "a.c" is picked for a path that does not exist.
  it.fails("adds no nested pair for a key whose middle segment is missing", async () => {
    await assert(
      property(
        constantFrom("a"),
        constantFrom("b"),
        constantFrom("c"),
        integer(),
        (first, missing, last, value) => {
          const object: Record<string, unknown> = {
            [first]: { [last]: value },
          };
          expect(
            leaves(pickDeep(object, `${first}.${missing}.${last}`)),
          ).toEqual([]);
        },
      ),
      { examples: [["a", "b", "c", 1]] },
    );
  });
});
