import { anything, assert, dictionary, property, string } from "fast-check";

import { isEmpty } from "@/Object/isEmpty";

describe("isEmpty properties", () => {
  it("is false as soon as one property exists, whatever its key and value are", async () => {
    await assert(
      property(
        dictionary(string(), anything()),
        string(),
        anything(),
        (object, key, value) => {
          Object.defineProperty(object, key, { enumerable: true, value });
          expect(isEmpty(object)).toBe(false);
        },
      ),
    );
  });

  it("is true once every property is removed", async () => {
    await assert(
      property(dictionary(string(), anything()), (object) => {
        for (const key of Object.keys(object)) {
          Reflect.deleteProperty(object, key);
        }
        expect(isEmpty(object)).toBe(true);
      }),
    );
  });

  it("ignores inherited properties and counts symbol properties", async () => {
    await assert(
      property(
        dictionary(string(), anything()),
        string(),
        anything(),
        (parent, description, value) => {
          const child: Record<PropertyKey, unknown> = Object.create(parent);
          expect(isEmpty(child)).toBe(true);
          Object.defineProperty(child, Symbol(description), { value });
          expect(isEmpty(child)).toBe(false);
        },
      ),
    );
  });
});
