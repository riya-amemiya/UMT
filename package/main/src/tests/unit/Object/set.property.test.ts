import {
  anything,
  array,
  assert,
  constantFrom,
  dictionary,
  integer,
  letrec,
  oneof,
  property,
  string,
  tuple,
  uniqueArray,
} from "fast-check";

import { get } from "@/Object/get";
import { has } from "@/Object/has";
import { set } from "@/Object/set";

// The JSDoc asks callers to sanitize __proto__, which reaches Object.prototype.
const segment = oneof(
  constantFrom("a", "b", "c", "constructor", "prototype", "toString"),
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

describe("set properties", () => {
  it("makes get return the value that was set", async () => {
    await assert(
      property(tree, path, anything(), (object, target, value) => {
        expect(get(set(object, target, value), target)).toBe(value);
        expect(has(object, target)).toBe(true);
      }),
    );
  });

  it("returns the object it was given", async () => {
    await assert(
      property(
        tree,
        array(segment, { maxLength: 4 }),
        anything(),
        (object, target, value) => {
          expect(set(object, target, value)).toBe(object);
        },
      ),
    );
  });

  it("does not touch a path that neither contains nor extends the target path", async () => {
    await assert(
      property(
        tree,
        divergingPaths,
        anything(),
        (object, [target, other], value) => {
          const read = (): unknown[] =>
            has(object, other) ? [get(object, other)] : [];
          const before = read();
          set(object, target, value);
          expect(read()).toEqual(before);
        },
      ),
    );
  });

  it("changes nothing when an existing value is set again", async () => {
    await assert(
      property(tree, path, integer(), (object, target, value) => {
        set(object, target, value);
        const before = JSON.stringify(object);
        set(object, target, get(object, target));
        expect(JSON.stringify(object)).toBe(before);
      }),
    );
  });

  it("creates only the objects along the path", async () => {
    await assert(
      property(path, integer(), (target, value) => {
        expect(JSON.stringify(set({}, target, value))).toBe(
          JSON.stringify(
            target.reduceRight<unknown>(
              (inner, key) => ({ [key]: inner }),
              value,
            ),
          ),
        );
      }),
    );
  });

  it("never reaches Object.prototype through constructor and prototype", async () => {
    await assert(
      property(
        array(constantFrom("constructor", "prototype", "polluted"), {
          minLength: 1,
          maxLength: 4,
        }),
        integer(),
        (target, value) => {
          const before = Reflect.ownKeys(Object.prototype);
          set({}, target, value);
          expect(Reflect.ownKeys(Object.prototype)).toEqual(before);
        },
      ),
    );
  });
});
