import {
  anything,
  array,
  assert,
  boolean,
  integer,
  oneof,
  property,
  record,
  string as stringArbitrary,
  uniqueArray,
} from "fast-check";

import { IsArray } from "@/Decorator/IsArray";
import { IsBoolean } from "@/Decorator/IsBoolean";
import { IsNumber } from "@/Decorator/IsNumber";
import { IsString } from "@/Decorator/IsString";
import { addFieldRule } from "@/Decorator/addFieldRule";
import { validateInstance } from "@/Decorator/validateInstance";

const fields = uniqueArray(
  record({ key: stringArbitrary(), valid: boolean() }),
  { selector: ({ key }) => key },
);
const value = oneof(stringArbitrary(), integer(), boolean(), array(anything()));

describe("validateInstance properties", () => {
  it("reports one issue per invalid field in declaration order", async () => {
    await assert(
      property(fields, fields, (inherited, declared) => {
        const base = {};
        const prototype = Object.create(base) as object;
        for (const [target, list] of [
          [base, inherited],
          [
            prototype,
            declared.filter(({ key }) =>
              inherited.every((field) => field.key !== key),
            ),
          ],
        ] as const) {
          for (const { key, valid } of list) {
            addFieldRule(target, key, {
              validate: () => valid,
              message: `${key} is invalid`,
            });
          }
        }
        const instance = Object.create(prototype) as object;
        const issues = [...inherited, ...declared]
          .filter(
            ({ key, valid }, index, all) =>
              !valid && all.findIndex((field) => field.key === key) === index,
          )
          .map(({ key }) => ({ path: key, message: `${key} is invalid` }));
        const result = validateInstance(instance);
        if (result.type === "success") {
          expect(issues).toEqual([]);
          expect(result.value).toBe(instance);
        } else {
          expect(issues.length).toBeGreaterThan(0);
          expect(result.error).toEqual(issues);
        }
      }),
    );
  });

  it("agrees with typeof checks over every combination of field values", async () => {
    await assert(
      property(value, value, value, value, (label, count, active, items) => {
        class Bag {
          @IsString label: unknown = label;
          @IsNumber count: unknown = count;
          @IsBoolean active: unknown = active;
          @IsArray items: unknown = items;
        }
        const invalid = [
          ...(typeof label === "string" ? [] : ["label"]),
          ...(typeof count === "number" ? [] : ["count"]),
          ...(typeof active === "boolean" ? [] : ["active"]),
          ...(Array.isArray(items) ? [] : ["items"]),
        ];
        const result = validateInstance(new Bag());
        expect(
          result.type === "error" ? result.error.map(({ path }) => path) : [],
        ).toEqual(invalid);
      }),
    );
  });

  it("does not change the instance", async () => {
    await assert(
      property(value, value, (label, count) => {
        class Bag {
          @IsString label: unknown = label;
          @IsNumber count: unknown = count;
        }
        const instance = Object.freeze(new Bag());
        validateInstance(instance);
        expect(instance).toEqual(new Bag());
        expect(instance.label).toBe(label);
        expect(instance.count).toBe(count);
      }),
    );
  });
});
