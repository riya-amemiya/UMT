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

import { IsBoolean } from "@/Decorator/IsBoolean";
import { validateInstance } from "@/Decorator/validateInstance";

describe("IsBoolean properties", () => {
  it("accepts both booleans", async () => {
    await assert(
      property(boolean(), (input) => {
        class Box {
          @IsBoolean field: unknown = input;
        }
        expect(validateInstance(new Box()).type).toBe("success");
      }),
    );
  });

  it("rejects every other value, truthy or falsy", async () => {
    await assert(
      property(
        oneof(
          constantFrom<unknown>(null, undefined, 0, 1, "", "true", "false"),
          double(),
          bigInt(),
          stringArbitrary(),
          array(anything()),
          dictionary(stringArbitrary(), anything()),
          boolean().map((value) => new Set([value])),
        ),
        (input) => {
          class Box {
            @IsBoolean field: unknown = input;
          }
          expect(validateInstance(new Box())).toEqual({
            type: "error",
            error: [{ path: "field", message: "field must be a boolean" }],
          });
        },
      ),
    );
  });

  it("names the decorated field in the issue", async () => {
    await assert(
      property(stringArbitrary({ unit: "binary" }), (key) => {
        const prototype = {};
        IsBoolean(prototype, key);
        const instance = Object.create(prototype, {
          [key]: { value: undefined },
        }) as object;
        expect(validateInstance(instance)).toEqual({
          type: "error",
          error: [{ path: key, message: `${key} must be a boolean` }],
        });
      }),
      { examples: [["__proto__"]] },
    );
  });
});
