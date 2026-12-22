import {
  anything,
  array,
  assert,
  constantFrom,
  dictionary,
  integer,
  property,
  string,
  tuple,
  uniqueArray,
} from "fast-check";

import { flattenObject } from "@/Object/flattenObject";
import { get } from "@/Object/get";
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

  // { a: { x: 1 }, "a.b": 2 } comes back changed to { a: { x: 1, b: 2 }, "a.b": 2 },
  // because the object stored at "a" is extended in place.
  it.fails("does not change an object value that another path extends", async () => {
    await assert(
      property(
        constantFrom("a"),
        constantFrom("b"),
        integer(),
        (parent, child, value) => {
          const inner = { x: 1 };
          unflattenObject({ [parent]: inner, [`${parent}.${child}`]: value });
          expect(inner).toEqual({ x: 1 });
        },
      ),
      { examples: [["a", "b", 2]] },
    );
  });
});
