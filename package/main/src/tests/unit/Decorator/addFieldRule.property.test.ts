import {
  array,
  assert,
  property,
  string as stringArbitrary,
  tuple,
} from "fast-check";

import { addFieldRule } from "@/Decorator/addFieldRule";
import { getFieldMeta } from "@/Decorator/getFieldMeta";

describe("addFieldRule properties", () => {
  it("keeps the rules of each field in registration order", async () => {
    await assert(
      property(
        array(tuple(stringArbitrary({ maxLength: 1 }), stringArbitrary())),
        (entries) => {
          const target = {};
          const registered = entries.map(([key, message]) => ({
            key,
            rule: { validate: () => true, message },
          }));
          for (const { key, rule } of registered) {
            addFieldRule(target, key, rule);
          }
          for (const { key } of registered) {
            const { rules, optional, nullable } = getFieldMeta(target, key);
            const expected = registered.filter((entry) => entry.key === key);
            expect(rules).toHaveLength(expected.length);
            for (const [index, rule] of rules.entries()) {
              expect(rule).toBe(expected[index].rule);
            }
            expect(optional).toBe(false);
            expect(nullable).toBe(false);
          }
        },
      ),
    );
  });

  it("leaves other targets untouched", async () => {
    await assert(
      property(stringArbitrary(), stringArbitrary(), (key, message) => {
        const target = {};
        const derived = Object.create(target) as object;
        addFieldRule(target, key, { validate: () => true, message });
        expect(getFieldMeta(derived, key).rules).toEqual([]);
        expect(getFieldMeta({}, key).rules).toEqual([]);
      }),
      { examples: [["__proto__", ""]] },
    );
  });
});
