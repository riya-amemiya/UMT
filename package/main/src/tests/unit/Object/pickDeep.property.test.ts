import {
  array,
  assert,
  constant,
  constantFrom,
  dictionary,
  integer,
  letrec,
  nat,
  oneof,
  property,
  shuffledSubarray,
  string,
  tuple,
} from "fast-check";

import { pickDeep } from "@/Object/pickDeep";

const inheritedName = constantFrom<string>(
  "__proto__",
  "constructor",
  "prototype",
  "valueOf",
  "map",
  "length",
);
const { tree } = letrec<{ tree: Record<string, unknown> }>((tie) => ({
  tree: dictionary(
    oneof(
      string({ maxLength: 3 }).filter((key) => !key.includes(".")),
      inheritedName,
    ),
    oneof({ maxDepth: 3 }, integer(), constantFrom(null), tie("tree")),
    { maxKeys: 5 },
  ),
}));

const segment = oneof(inheritedName, constantFrom("a", "0"));
const { source } = letrec<{ source: Record<string, unknown> }>((tie) => ({
  source: dictionary(
    segment,
    oneof(
      { maxDepth: 3 },
      integer(),
      array(tie("source"), { maxLength: 2 }),
      tie("source"),
    ),
    { maxKeys: 3, noNullPrototype: true },
  ),
}));

const globals = [
  Object,
  Array,
  Object.prototype,
  Array.prototype,
  Function.prototype,
  Object.prototype.valueOf,
  Array.prototype.map,
].map((target) => ({
  target,
  descriptors: Object.getOwnPropertyDescriptors(
    target,
  ) as PropertyDescriptorMap,
}));
const changedGlobals = () =>
  globals.filter(({ target, descriptors }) => {
    const keys = Reflect.ownKeys(target);
    return (
      keys.length !== Reflect.ownKeys(descriptors).length ||
      keys.some(
        (key) =>
          Object.getOwnPropertyDescriptor(target, key)?.value !==
          descriptors[key]?.value,
      )
    );
  });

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
  afterEach(() => {
    for (const { target, descriptors } of globals) {
      for (const key of Reflect.ownKeys(target)) {
        if (!Object.hasOwn(descriptors, key)) {
          Reflect.deleteProperty(target, key);
        }
      }
      Object.defineProperties(target, descriptors);
    }
  });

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
      { examples: [[[{ valueOf: { a: 1 } }, ["valueOf.a"]]]] },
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

  it("adds no nested pair for a key with a missing segment anywhere", async () => {
    await assert(
      property(
        tree.chain((object) =>
          tuple(
            constant(object),
            constantFrom("", ...nodes(object).map(([key]) => key)),
          ),
        ),
        nat(),
        ([object, key], seed) => {
          const segments = key.split(".");
          const path = segments.toSpliced(
            seed % (segments.length + 1),
            0,
            "missing",
          );
          expect(leaves(pickDeep(object, path.join(".")))).toEqual([]);
        },
      ),
      {
        examples: [
          [[{ a: { c: 1 } }, "a.c"], 1],
          [[{ a: 1 }, "a"], 0],
        ],
      },
    );
  });

  it("keeps a value picked as a whole when later keys go below it", async () => {
    await assert(
      property(
        source,
        segment,
        array(array(segment, { minLength: 1, maxLength: 3 })),
        (object, key, paths) => {
          const before = JSON.stringify(object);
          const picked: Record<string, unknown> = pickDeep(
            object,
            key,
            ...paths.map((path) => [key, ...path].join(".")),
          );
          expect(Object.hasOwn(picked, key)).toBe(Object.hasOwn(object, key));
          if (Object.hasOwn(object, key)) {
            expect(picked[key]).toBe(object[key]);
          }
          expect(JSON.stringify(object)).toBe(before);
        },
      ),
      {
        examples: [
          [{ a: Object.freeze({ b: 1 }) }, "a", [["b"]]],
          [{ a: null }, "a", [["b"]]],
        ],
      },
    );
  });

  it("uses own properties only, whatever the segments of a key", async () => {
    await assert(
      property(
        source,
        array(
          array(segment, { minLength: 1, maxLength: 4 }).map((path) =>
            path.join("."),
          ),
        ),
        (object, keys) => {
          const before = JSON.stringify(object);
          const picked = pickDeep(object, ...keys);
          expect(changedGlobals()).toEqual([]);
          expect(JSON.stringify(object)).toBe(before);
          for (const value of [
            picked,
            ...nodes(picked).map(([, child]) => child),
          ]) {
            if (typeof value === "object") {
              expect(Object.getPrototypeOf(value)).toBe(
                Array.isArray(value) ? Array.prototype : Object.prototype,
              );
            }
          }
        },
      ),
      {
        examples: [
          [{ a: [] }, ["a.__proto__.map"]],
          [{ a: 1 }, ["constructor.prototype.a", "__proto__.a"]],
          [{ valueOf: { a: 1 } }, ["valueOf.a"]],
        ],
      },
    );
  });
});
