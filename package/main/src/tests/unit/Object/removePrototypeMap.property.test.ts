import {
  anything,
  array,
  assert,
  constantFrom,
  dictionary,
  oneof,
  property,
  string,
} from "fast-check";

import { removePrototypeMap } from "@/Object/removePrototypeMap";

const dangerous = ["__proto__", "constructor", "prototype"];
const objectsArbitrary = array(
  dictionary(oneof(constantFrom(...dangerous), string()), anything()),
);

describe("removePrototypeMap properties", () => {
  it("sanitizes the item at every index", async () => {
    await assert(
      property(objectsArbitrary, (objects) => {
        const results: Record<string, unknown>[] = removePrototypeMap(objects);
        expect(results).toHaveLength(objects.length);
        for (const [index, result] of results.entries()) {
          expect(Object.getPrototypeOf(result)).toBeNull();
          expect(Object.entries(result)).toEqual(
            Object.entries(objects[index]).filter(
              ([key]) => !dangerous.includes(key),
            ),
          );
        }
      }),
    );
  });

  it("changes neither the array nor its items", async () => {
    await assert(
      property(objectsArbitrary, (objects) => {
        const items = [...objects];
        const before = items.map((item) => Object.entries(item));
        expect(removePrototypeMap(objects)).not.toBe(objects);
        expect(objects).toHaveLength(items.length);
        for (const [index, item] of items.entries()) {
          expect(objects[index]).toBe(item);
          expect(Object.entries(item)).toEqual(before[index]);
        }
      }),
    );
  });
});
