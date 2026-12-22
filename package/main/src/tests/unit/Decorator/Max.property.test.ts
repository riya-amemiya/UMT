import {
  anything,
  array,
  assert,
  bigInt,
  boolean,
  constantFrom,
  double,
  oneof,
  property,
  record,
} from "fast-check";

import { Max } from "@/Decorator/Max";
import { validateInstance } from "@/Decorator/validateInstance";

describe("Max properties", () => {
  it("accepts a number exactly when it is at or below the maximum", async () => {
    await assert(
      property(
        double({ noNaN: true }),
        double({ noNaN: true }),
        (maximum, input) => {
          class Box {
            @Max(maximum) field = input;
          }
          expect(validateInstance(new Box())).toEqual(
            Math.min(input, maximum) === input
              ? { type: "success", value: new Box() }
              : {
                  type: "error",
                  error: [
                    {
                      path: "field",
                      message: `field must be at most ${maximum}`,
                    },
                  ],
                },
          );
        },
      ),
    );
  });

  it("accepts the maximum itself", async () => {
    await assert(
      property(double({ noNaN: true }), (maximum) => {
        class Box {
          @Max(maximum) field = maximum;
        }
        expect(validateInstance(new Box()).type).toBe("success");
      }),
    );
  });

  it("rejects NaN and every value that is not a number", async () => {
    await assert(
      property(
        constantFrom(Number.NEGATIVE_INFINITY, 0, Number.POSITIVE_INFINITY),
        oneof(
          constantFrom(Number.NaN, null, undefined),
          boolean(),
          bigInt(),
          double().map(String),
          array(anything()),
          record({ field: double() }),
        ),
        (maximum, input) => {
          class Box {
            @Max(maximum) field: unknown = input;
          }
          expect(validateInstance(new Box()).type).toBe("error");
        },
      ),
    );
  });
});
