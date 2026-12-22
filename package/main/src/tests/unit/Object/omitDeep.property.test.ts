import {
  array,
  assert,
  constantFrom,
  dictionary,
  integer,
  letrec,
  oneof,
  property,
  string,
} from "fast-check";

import { omitDeep } from "@/Object/omitDeep";

// The JSDoc asks callers to sanitize __proto__.
const segment = oneof(
  constantFrom("a", "b", "", "constructor", "toString"),
  string().filter((key) => key !== "__proto__" && !key.includes(".")),
);
const keysArbitrary = array(
  array(segment, { minLength: 1, maxLength: 3 }).map((path) => path.join(".")),
  { maxLength: 5 },
);
const { tree } = letrec<{ tree: Record<string, unknown> }>((tie) => ({
  tree: dictionary(
    segment,
    oneof({ maxDepth: 3 }, integer(), constantFrom(null), tie("tree")),
    { maxKeys: 5 },
  ),
}));

const leaves = (value: unknown, path: string[] = []): [string, unknown][] =>
  value !== null && typeof value === "object"
    ? Object.entries(value).flatMap(([key, child]) =>
        leaves(child, [...path, key]),
      )
    : [[path.join("."), value]];

describe("omitDeep properties", () => {
  it("removes exactly the nested pairs at or below a listed key", async () => {
    await assert(
      property(tree, keysArbitrary, (object, keys) => {
        expect(leaves(omitDeep(object, ...keys))).toEqual(
          leaves(object).filter(
            ([path]) => !keys.some((key) => `${path}.`.startsWith(`${key}.`)),
          ),
        );
      }),
    );
  });

  it("does not depend on the order or repetition of the keys", async () => {
    await assert(
      property(tree, keysArbitrary, (object, keys) => {
        expect(
          JSON.stringify(omitDeep(object, ...keys.toReversed(), ...keys)),
        ).toBe(JSON.stringify(omitDeep(object, ...keys)));
      }),
    );
  });

  it("does not change the input and returns a new object", async () => {
    await assert(
      property(tree, keysArbitrary, (object, keys) => {
        const before = JSON.stringify(object);
        expect(omitDeep(object, ...keys)).not.toBe(object);
        expect(JSON.stringify(object)).toBe(before);
        expect(JSON.stringify(omitDeep(object))).toBe(before);
      }),
    );
  });

  it("keeps symbol properties", async () => {
    const tag = Symbol("tag");
    await assert(
      property(tree, keysArbitrary, integer(), (object, keys, value) => {
        const result: Record<symbol, unknown> = omitDeep(
          { ...object, [tag]: value } as Record<string, unknown>,
          ...keys,
        );
        expect(result[tag]).toBe(value);
      }),
      { examples: [[{ a: 1 }, ["a"], 2]] },
    );
  });
});
