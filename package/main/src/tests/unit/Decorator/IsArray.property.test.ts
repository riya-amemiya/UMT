import {
  anything,
  array,
  assert,
  bigInt,
  boolean,
  constantFrom,
  dictionary,
  double,
  oneof,
  property,
  string as stringArbitrary,
  uint8Array,
} from "fast-check";

import { IsArray } from "@/Decorator/IsArray";
import { validateInstance } from "@/Decorator/validateInstance";

describe("IsArray properties", () => {
  it("accepts any array", async () => {
    await assert(
      property(array(anything()), (input) => {
        class Box {
          @IsArray field: unknown = input;
        }
        expect(validateInstance(new Box()).type).toBe("success");
      }),
    );
  });

  it("rejects every other value, array-likes included", async () => {
    await assert(
      property(
        oneof(
          constantFrom(null, undefined),
          boolean(),
          double(),
          bigInt(),
          stringArbitrary(),
          uint8Array(),
          dictionary(stringArbitrary(), anything()),
          double().map((length) => ({ length })),
        ),
        (input) => {
          class Box {
            @IsArray field: unknown = input;
          }
          expect(validateInstance(new Box())).toEqual({
            type: "error",
            error: [{ path: "field", message: "field must be an array" }],
          });
        },
      ),
    );
  });

  it("names the decorated field in the issue", async () => {
    await assert(
      property(stringArbitrary({ unit: "binary" }), (key) => {
        const prototype = {};
        IsArray(prototype, key);
        const instance = Object.create(prototype, {
          [key]: { value: undefined },
        }) as object;
        expect(validateInstance(instance)).toEqual({
          type: "error",
          error: [{ path: key, message: `${key} must be an array` }],
        });
      }),
      { examples: [["__proto__"]] },
    );
  });
});
