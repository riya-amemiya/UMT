import {
  array,
  assert,
  constantFrom,
  dictionary,
  integer,
  letrec,
  object as objectArbitrary,
  oneof,
  property,
} from "fast-check";

import { get } from "@/Object/get";
import { has } from "@/Object/has";
import { mergeDeep } from "@/Object/mergeDeep";
import { removePrototypeDeep } from "@/Object/removePrototypeDeep";

const { tree } = letrec<{ tree: Record<string, unknown> }>((tie) => ({
  tree: dictionary(
    constantFrom("a", "b", "c", "constructor", "toString"),
    oneof(
      { maxDepth: 3 },
      integer(),
      constantFrom(null),
      array(integer(), { maxLength: 3 }),
      tie("tree"),
    ),
    { maxKeys: 4 },
  ),
}));

const leaves = (value: unknown, path: string[] = []): [string[], unknown][] =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? Object.entries(value).flatMap(([key, child]) =>
        leaves(child, [...path, key]),
      )
    : [[path, value]];

describe("mergeDeep properties", () => {
  it("gives the source precedence at every nested path it defines", async () => {
    await assert(
      property(tree, tree, (target, source) => {
        const merged = mergeDeep(target, source);
        for (const [path, value] of leaves(source)) {
          expect(get(merged, path)).toBe(value);
        }
      }),
    );
  });

  it("keeps the target at every nested path that the source leaves alone", async () => {
    await assert(
      property(tree, tree, (target, source) => {
        const merged = mergeDeep(target, source);
        const sourceLeaves = leaves(source);
        for (const [path, value] of leaves(target)) {
          const isReplaced =
            has(source, path) ||
            sourceLeaves.some(([replaced]) =>
              replaced.every((key, index) => key === path[index]),
            );
          if (!isReplaced) {
            expect(get(merged, path)).toBe(value);
          }
        }
      }),
    );
  });

  it("adds no nested pair that neither the target nor the source has", async () => {
    await assert(
      property(tree, tree, (target, source) => {
        for (const [path, value] of leaves(mergeDeep(target, source))) {
          expect([get(target, path), get(source, path)]).toContain(value);
        }
      }),
    );
  });

  it("merges several sources from left to right", async () => {
    await assert(
      property(
        tree,
        array(tree, { minLength: 1, maxLength: 4 }),
        (target, sources) => {
          expect(JSON.stringify(mergeDeep(target, ...sources))).toBe(
            JSON.stringify(
              sources.reduce<Record<string, unknown>>(
                (merged, source) => mergeDeep(merged, source),
                target,
              ),
            ),
          );
        },
      ),
    );
  });

  it("skips null and undefined between the sources", async () => {
    await assert(
      property(
        tree,
        array(oneof(tree, constantFrom(null, undefined))),
        (target, sources) => {
          expect(
            mergeDeep(target, ...(sources as Record<string, unknown>[])),
          ).toEqual(
            mergeDeep(target, ...sources.filter((source) => source != null)),
          );
        },
      ),
    );
  });

  it("has the empty object as identity and is idempotent", async () => {
    await assert(
      property(tree, (object) => {
        const text = JSON.stringify(object);
        expect(JSON.stringify(mergeDeep(object, {}))).toBe(text);
        expect(JSON.stringify(mergeDeep({}, object))).toBe(text);
        expect(JSON.stringify(mergeDeep(object, object))).toBe(text);
      }),
    );
  });

  it("changes neither the target nor the sources", async () => {
    await assert(
      property(tree, tree, tree, (target, first, second) => {
        const before = JSON.stringify([target, first, second]);
        mergeDeep(target, first, second);
        expect(JSON.stringify([target, first, second])).toBe(before);
      }),
    );
  });

  it("never changes Object.prototype and keeps sanitized sources clean", async () => {
    const payload = objectArbitrary({
      key: constantFrom("__proto__", "constructor", "prototype", "a"),
    });
    await assert(
      property(payload, payload, (first, second) => {
        const before = Reflect.ownKeys(Object.prototype);
        mergeDeep({}, first, second);
        expect(Reflect.ownKeys(Object.prototype)).toEqual(before);

        const merged = mergeDeep(
          {},
          removePrototypeDeep(first),
          removePrototypeDeep(second),
        );
        expect(Object.getPrototypeOf(merged)).toBe(Object.prototype);
        expect(Object.keys(merged)).toEqual(
          Object.hasOwn(first, "a") || Object.hasOwn(second, "a") ? ["a"] : [],
        );
      }),
    );
  });
});
