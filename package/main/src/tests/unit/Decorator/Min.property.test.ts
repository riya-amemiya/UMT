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

import { Min } from "@/Decorator/Min";
import { validateInstance } from "@/Decorator/validateInstance";

describe("Min properties", () => {
  it("accepts a number exactly when it is at or above the minimum", async () => {
    await assert(
      property(
        double({ noNaN: true }),
        double({ noNaN: true }),
        (minimum, input) => {
          class Box {
            @Min(minimum) field = input;
          }
          expect(validateInstance(new Box())).toEqual(
            Math.max(input, minimum) === input
              ? { type: "success", value: new Box() }
              : {
                  type: "error",
                  error: [
                    {
                      path: "field",
                      message: `field must be at least ${minimum}`,
                    },
                  ],
                },
          );
        },
      ),
    );
  });

  it("accepts the minimum itself", async () => {
    await assert(
      property(double({ noNaN: true }), (minimum) => {
        class Box {
          @Min(minimum) field = minimum;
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
        (minimum, input) => {
          class Box {
            @Min(minimum) field: unknown = input;
          }
          expect(validateInstance(new Box()).type).toBe("error");
        },
      ),
    );
  });
});
