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
} from "fast-check";

import { IsString } from "@/Decorator/IsString";
import { validateInstance } from "@/Decorator/validateInstance";

describe("IsString properties", () => {
  it("accepts any string", async () => {
    await assert(
      property(stringArbitrary({ unit: "binary" }), (input) => {
        class Box {
          @IsString field: unknown = input;
        }
        expect(validateInstance(new Box()).type).toBe("success");
      }),
    );
  });

  it("rejects every other value", async () => {
    await assert(
      property(
        oneof(
          constantFrom(null, undefined),
          boolean(),
          double(),
          bigInt(),
          array(stringArbitrary()),
          dictionary(stringArbitrary(), anything()),
        ),
        (input) => {
          class Box {
            @IsString field: unknown = input;
          }
          expect(validateInstance(new Box())).toEqual({
            type: "error",
            error: [{ path: "field", message: "field must be a string" }],
          });
        },
      ),
    );
  });

  it("names the decorated field in the issue", async () => {
    await assert(
      property(stringArbitrary({ unit: "binary" }), (key) => {
        const prototype = {};
        IsString(prototype, key);
        const instance = Object.create(prototype, {
          [key]: { value: undefined },
        }) as object;
        expect(validateInstance(instance)).toEqual({
          type: "error",
          error: [{ path: key, message: `${key} must be a string` }],
        });
      }),
      { examples: [["__proto__"]] },
    );
  });
});
