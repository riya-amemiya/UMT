import {
  anything,
  array,
  assert,
  constantFrom,
  dictionary,
  letrec,
  oneof,
  property,
  string,
} from "fast-check";

import { flattenObject } from "@/Object/flattenObject";
import { isPlainObject } from "@/Object/isPlainObject";
import { unflattenObject } from "@/Object/unflattenObject";

const separator = constantFrom(".", "/", "::", "->", "__");
const key = string().filter((text) => !/[./:>_-]/.test(text));
const { tree } = letrec<{ tree: Record<string, unknown> }>((tie) => ({
  tree: dictionary(
    key,
    oneof(
      { maxDepth: 3 },
      constantFrom<unknown>(0, "", null, undefined, Number.NaN, false),
      array(anything()),
      tie("tree"),
    ),
    { maxKeys: 5 },
  ),
}));

describe("flattenObject properties", () => {
  it("is undone by unflattenObject when no key contains the separator", async () => {
    await assert(
      property(tree, separator, (object, glue) => {
        expect(unflattenObject(flattenObject(object, glue), glue)).toEqual(
          object,
        );
      }),
    );
  });

  it("leaves no plain object with keys among the values", async () => {
    await assert(
      property(tree, separator, (object, glue) => {
        for (const value of Object.values(flattenObject(object, glue))) {
          expect(isPlainObject(value) && Object.keys(value).length > 0).toBe(
            false,
          );
        }
      }),
    );
  });

  it("is idempotent", async () => {
    await assert(
      property(tree, (object) => {
        const flat = flattenObject(object);
        expect(Object.entries(flattenObject(flat))).toEqual(
          Object.entries(flat),
        );
      }),
    );
  });

  it("prefixes the children of an empty top-level key with the separator", async () => {
    await assert(
      property(key, (child) => {
        expect(flattenObject({ "": { [child]: 1 } })).toEqual({
          [`.${child}`]: 1,
        });
      }),
      { examples: [["a"]] },
    );
  });
});
