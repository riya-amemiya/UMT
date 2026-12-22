import {
  array,
  assert,
  boolean,
  integer,
  property,
  string as stringArbitrary,
} from "fast-check";

import { addFieldRule } from "@/Decorator/addFieldRule";
import { getFieldMeta } from "@/Decorator/getFieldMeta";
import { markOptional } from "@/Decorator/markOptional";
import { validateField } from "@/Decorator/validateField";

describe("markOptional properties", () => {
  it("sets only the optional flag however often it is applied", async () => {
    await assert(
      property(
        stringArbitrary(),
        array(stringArbitrary()),
        boolean(),
        integer({ min: 1, max: 5 }),
        (key, messages, nullable, times) => {
          const target = {};
          const rules = messages.map((message) => ({
            validate: () => false,
            message,
          }));
          for (const rule of rules) {
            addFieldRule(target, key, rule);
          }
          getFieldMeta(target, key).nullable = nullable;
          for (let count = 0; count < times; count++) {
            markOptional(target, key);
          }
          expect(getFieldMeta(target, key)).toEqual({
            rules,
            nullable,
            optional: true,
          });
        },
      ),
    );
  });

  it("affects no other field and no other target", async () => {
    await assert(
      property(stringArbitrary(), stringArbitrary(), (key, suffix) => {
        const target = {};
        markOptional(target, key);
        expect(getFieldMeta(target, `${key}.${suffix}`).optional).toBe(false);
        expect(getFieldMeta({}, key).optional).toBe(false);
      }),
    );
  });

  it("makes validateField accept undefined whatever the rules say", async () => {
    await assert(
      property(
        stringArbitrary(),
        array(stringArbitrary(), { minLength: 1 }),
        (key, messages) => {
          const target = {};
          for (const message of messages) {
            addFieldRule(target, key, { validate: () => false, message });
          }
          expect(validateField(getFieldMeta(target, key), undefined)).toBe(
            messages[0],
          );
          markOptional(target, key);
          expect(validateField(getFieldMeta(target, key), undefined)).toBe(
            undefined,
          );
        },
      ),
    );
  });
});
