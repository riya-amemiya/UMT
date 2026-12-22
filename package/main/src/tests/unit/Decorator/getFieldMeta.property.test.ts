import {
  assert,
  property,
  string as stringArbitrary,
  uniqueArray,
} from "fast-check";

import { getFieldMeta } from "@/Decorator/getFieldMeta";

const propertyKeys = uniqueArray(
  stringArbitrary().map((text) => [text, Symbol(text)]),
  { selector: ([text]) => text },
).map((pairs) => pairs.flat());

describe("getFieldMeta properties", () => {
  it("creates an empty entry on first access and returns it afterwards", async () => {
    await assert(
      property(propertyKeys, (keys) => {
        const target = {};
        for (const key of keys) {
          const meta = getFieldMeta(target, key);
          expect(meta).toEqual({ rules: [], optional: false, nullable: false });
          expect(getFieldMeta(target, key)).toBe(meta);
        }
      }),
      { examples: [[["__proto__", "constructor", "toString"]]] },
    );
  });

  it("keeps a separate entry per field and per target", async () => {
    await assert(
      property(propertyKeys, (keys) => {
        const targets = [{}, {}];
        const entries = targets.flatMap((target) =>
          keys.map((key) => getFieldMeta(target, key)),
        );
        expect(new Set(entries).size).toBe(keys.length * targets.length);
        expect(new Set(entries.map((entry) => entry.rules)).size).toBe(
          keys.length * targets.length,
        );
      }),
    );
  });
});
