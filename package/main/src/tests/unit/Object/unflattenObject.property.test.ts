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

import { flattenObject } from "@/Object/flattenObject";
import { get } from "@/Object/get";
import { has } from "@/Object/has";
import { unflattenObject } from "@/Object/unflattenObject";

const separator = constantFrom(".", "/", "::", "->", "__");
const segment = string({ minLength: 1 }).filter(
  (text) => !/[./:>_-]/.test(text),
);
// Paths of one length cannot be prefixes of each other, so no entry replaces another.
const entries = integer({ min: 1, max: 4 }).chain((length) =>
  uniqueArray(
    tuple(
      array(segment, { minLength: length, maxLength: length }),
      constantFrom<unknown>(0, "", null, undefined, false, Number.NaN),
    ),
    { selector: ([path]) => JSON.stringify(path) },
  ),
);

describe("unflattenObject properties", () => {
  afterEach(() => {
    Reflect.deleteProperty(Object.prototype, "a");
  });

  it("stores every value at its split path", async () => {
    await assert(
      property(entries, separator, (pairs, glue) => {
        const nested = unflattenObject(
          Object.fromEntries(
            pairs.map(([path, value]) => [path.join(glue), value]),
          ),
          glue,
        );
        for (const [path, value] of pairs) {
          expect(get(nested, path)).toBe(value);
        }
      }),
    );
  });

  it("is undone by flattenObject when no path is a prefix of another", async () => {
    await assert(
      property(entries, separator, (pairs, glue) => {
        const flat = Object.fromEntries(
          pairs.map(([path, value]) => [path.join(glue), value]),
        );
        const restored = flattenObject(unflattenObject(flat, glue), glue);
        expect(Object.keys(restored).toSorted()).toEqual(
          Object.keys(flat).toSorted(),
        );
        expect(restored).toEqual(flat);
      }),
    );
  });

  it("copies the entries when no key contains the separator", async () => {
    await assert(
      property(dictionary(segment, anything()), separator, (flat, glue) => {
        expect(Object.entries(unflattenObject(flat, glue))).toEqual(
          Object.entries(flat),
        );
      }),
    );
  });

  it("does not change a value that other paths extend", async () => {
    const shortKey = constantFrom("a", "b", "0", "1");
    const { value: nestedValue } = letrec<{ value: unknown }>((tie) => ({
      value: oneof(
        { maxDepth: 2 },
        constantFrom<unknown>(1, "text", null),
        array(tie("value"), { maxLength: 3 }),
        dictionary(shortKey, tie("value"), { maxKeys: 3 }),
      ),
    }));
    await assert(
      property(
        nestedValue,
        array(array(shortKey, { minLength: 1, maxLength: 3 })),
        (value, extensions) => {
          const flat = {
            top: value,
            ...Object.fromEntries(
              extensions.map((path) => [["top", ...path].join("."), 2]),
            ),
          };
          const before = JSON.stringify(flat);
          const nested = unflattenObject(flat);
          expect(JSON.stringify(flat)).toBe(before);
          const lastPath = Object.keys(flat).at(-1) ?? "";
          expect(get(nested, lastPath)).toBe(get(flat, [lastPath]));
        },
      ),
      {
        examples: [
          [{ a: 1 }, [["b"]]],
          [{ a: { b: 1 } }, [["a", "0"]]],
        ],
      },
    );
  });

  it("extends a copy of an array or object value", async () => {
    await assert(
      property(
        array(integer(), { minLength: 1 }),
        dictionary(segment, integer()),
        integer(),
        (values, object, value) => {
          expect(
            unflattenObject({
              list: values,
              "list.0": value,
              object,
              "object./": value,
            }),
          ).toEqual({
            list: values.with(0, value),
            object: { ...object, "/": value },
          });
        },
      ),
    );
  });

  it("stores every path in own properties of the result", async () => {
    const inheritedName = constantFrom(
      "__proto__",
      "constructor",
      "toString",
      "a",
    );
    const before = Reflect.ownKeys(Object.prototype);
    await assert(
      property(
        array(inheritedName, { minLength: 1, maxLength: 4 }),
        integer(),
        (path, value) => {
          const nested = unflattenObject({ [path.join(".")]: value });
          expect(has(nested, path)).toBe(true);
          expect(get(nested, path)).toBe(value);
          expect(Object.getPrototypeOf(nested)).toBe(Object.prototype);
          expect(Reflect.ownKeys(Object.prototype)).toEqual(before);
        },
      ),
      { examples: [[["__proto__", "a"], 1]] },
    );
  });
});
