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

import { IsNumber } from "@/Decorator/IsNumber";
import { validateInstance } from "@/Decorator/validateInstance";

describe("IsNumber properties", () => {
  it("accepts every finite number", async () => {
    await assert(
      property(double({ noNaN: true, noDefaultInfinity: true }), (input) => {
        class Box {
          @IsNumber field: unknown = input;
        }
        expect(validateInstance(new Box()).type).toBe("success");
      }),
    );
  });

  it("rejects non-finite numbers, numeric strings and every other type", async () => {
    await assert(
      property(
        oneof(
          constantFrom(
            Number.NaN,
            Number.POSITIVE_INFINITY,
            Number.NEGATIVE_INFINITY,
          ),
          constantFrom(null, undefined),
          boolean(),
          bigInt(),
          double().map(String),
          stringArbitrary(),
          array(anything()),
          dictionary(stringArbitrary(), anything()),
        ),
        (input) => {
          class Box {
            @IsNumber field: unknown = input;
          }
          expect(validateInstance(new Box())).toEqual({
            type: "error",
            error: [{ path: "field", message: "field must be a number" }],
          });
        },
      ),
    );
  });

  it("names the decorated field in the issue", async () => {
    await assert(
      property(stringArbitrary({ unit: "binary" }), (key) => {
        const prototype = {};
        IsNumber(prototype, key);
        const instance = Object.create(prototype, {
          [key]: { value: undefined },
        }) as object;
        expect(validateInstance(instance)).toEqual({
          type: "error",
          error: [{ path: key, message: `${key} must be a number` }],
        });
      }),
      { examples: [["__proto__"]] },
    );
  });
});
