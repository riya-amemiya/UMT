import {
  array,
  assert,
  constantFrom,
  dictionary,
  jsonValue,
  letrec,
  oneof,
  property,
  string,
} from "fast-check";

import { removePrototypeMapDeep } from "@/Object/removePrototypeMapDeep";

const dangerous = ["__proto__", "constructor", "prototype"];
const { payload } = letrec<{
  node: unknown;
  payload: Record<string, unknown>;
}>((tie) => ({
  node: oneof(
    { maxDepth: 3 },
    jsonValue({ maxDepth: 1 }),
    array(tie("node"), { maxLength: 3 }),
    tie("payload"),
  ),
  payload: dictionary(
    oneof(constantFrom(...dangerous, "a", "b"), string()),
    tie("node"),
    { maxKeys: 4 },
  ),
}));

describe("removePrototypeMapDeep properties", () => {
  it("drops the dangerous keys of every item at every depth like a JSON reviver", async () => {
    await assert(
      property(array(payload, { maxLength: 5 }), (objects) => {
        expect(JSON.stringify(removePrototypeMapDeep(objects))).toBe(
          JSON.stringify(
            JSON.parse(JSON.stringify(objects), (key, value: unknown) =>
              dangerous.includes(key) ? undefined : value,
            ),
          ),
        );
      }),
    );
  });

  it("returns new items without a prototype and does not change the input", async () => {
    await assert(
      property(array(payload, { maxLength: 5 }), (objects) => {
        const before = JSON.stringify(objects);
        const originals = new Set(objects);
        for (const result of removePrototypeMapDeep(objects)) {
          expect(originals.has(result)).toBe(false);
          expect(Object.getPrototypeOf(result)).toBeNull();
        }
        expect(JSON.stringify(objects)).toBe(before);
      }),
    );
  });
});
