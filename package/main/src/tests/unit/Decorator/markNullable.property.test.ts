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
import { markNullable } from "@/Decorator/markNullable";
import { validateField } from "@/Decorator/validateField";

describe("markNullable properties", () => {
  it("sets only the nullable flag however often it is applied", async () => {
    await assert(
      property(
        stringArbitrary(),
        array(stringArbitrary()),
        boolean(),
        integer({ min: 1, max: 5 }),
        (key, messages, optional, times) => {
          const target = {};
          const rules = messages.map((message) => ({
            validate: () => false,
            message,
          }));
          for (const rule of rules) {
            addFieldRule(target, key, rule);
          }
          getFieldMeta(target, key).optional = optional;
          for (let count = 0; count < times; count++) {
            markNullable(target, key);
          }
          expect(getFieldMeta(target, key)).toEqual({
            rules,
            optional,
            nullable: true,
          });
        },
      ),
    );
  });

  it("affects no other field and no other target", async () => {
    await assert(
      property(stringArbitrary(), stringArbitrary(), (key, suffix) => {
        const target = {};
        markNullable(target, key);
        expect(getFieldMeta(target, `${key}.${suffix}`).nullable).toBe(false);
        expect(getFieldMeta({}, key).nullable).toBe(false);
      }),
    );
  });

  it("makes validateField accept null whatever the rules say", async () => {
    await assert(
      property(
        stringArbitrary(),
        array(stringArbitrary(), { minLength: 1 }),
        (key, messages) => {
          const target = {};
          for (const message of messages) {
            addFieldRule(target, key, { validate: () => false, message });
          }
          expect(validateField(getFieldMeta(target, key), null)).toBe(
            messages[0],
          );
          markNullable(target, key);
          expect(validateField(getFieldMeta(target, key), null)).toBe(
            undefined,
          );
        },
      ),
    );
  });
});
