import {
  anything,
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
  string,
  tuple,
  uniqueArray,
} from "fast-check";

import { get } from "@/Object/get";
import { has } from "@/Object/has";
import { unset } from "@/Object/unset";

// The JSDoc asks callers to sanitize __proto__.
const segment = oneof(
  constantFrom("a", "b", "c", "constructor", "toString"),
  string().filter((key) => key !== "__proto__"),
);
const path = array(segment, { minLength: 1, maxLength: 4 });
const { tree } = letrec<{ tree: Record<string, unknown> }>((tie) => ({
  tree: dictionary(
    segment,
    oneof({ maxDepth: 3 }, integer(), constantFrom(null), tie("tree")),
    { maxKeys: 5 },
  ),
}));

const divergingPaths = tuple(
  array(segment, { maxLength: 2 }),
  uniqueArray(segment, { minLength: 2, maxLength: 2 }),
  array(segment, { maxLength: 2 }),
  array(segment, { maxLength: 2 }),
).map(([shared, [left, right], leftRest, rightRest]) => [
  [...shared, left, ...leftRest],
  [...shared, right, ...rightRest],
]);

describe("unset properties", () => {
  it("removes the path from the result and keeps it in the input", async () => {
    await assert(
      property(tree, path, (object, target) => {
        const before = JSON.stringify(object);
        expect(has(unset(object, target), target)).toBe(false);
        expect(JSON.stringify(object)).toBe(before);
      }),
    );
  });

  it("keeps the reference at a path that neither contains nor extends the target path", async () => {
    await assert(
      property(tree, divergingPaths, (object, [target, other]) => {
        const result = unset(object, target);
        expect(has(result, other)).toBe(has(object, other));
        if (has(object, other)) {
          expect(get(result, other)).toBe(get(object, other));
        }
      }),
    );
  });

  it("returns an equal copy when the path is missing", async () => {
    await assert(
      property(tree, path, (object, target) => {
        const removed = unset(object, target);
        const again = unset(removed, target);
        expect(JSON.stringify(again)).toBe(JSON.stringify(removed));
        expect(again).not.toBe(removed);
      }),
    );
  });

  it("removes one array element and shifts the following ones", async () => {
    await assert(
      property(
        array(anything(), { minLength: 1 }),
        nat(),
        segment,
        (values, seed, key) => {
          const index = seed % values.length;
          expect(unset({ [key]: values }, [key, String(index)])).toEqual({
            [key]: values.toSpliced(index, 1),
          });
        },
      ),
    );
  });

  it("ignores array indexes that are out of range or not canonical", async () => {
    await assert(
      property(array(integer()), nat(), (values, offset) => {
        for (const index of [
          `${values.length + offset}`,
          `0${offset}`,
          `-${offset}`,
          `${offset}.5`,
          "length",
        ]) {
          expect(unset(values, [index])).toEqual(values);
        }
      }),
    );
  });

  // Returns {} for { a: 1, [Symbol("tag")]: 2 } and "a". The symbol property is
  // not on the path, and unset keeps it when the path is missing.
  it.fails("keeps symbol properties when it removes a string key", async () => {
    const tag = Symbol("tag");
    await assert(
      property(constant("a"), integer(), (key, value) => {
        expect(
          Object.getOwnPropertySymbols(unset({ [key]: 1, [tag]: value }, key)),
        ).toEqual([tag]);
      }),
      { examples: [["a", 2]] },
    );
  });
});
