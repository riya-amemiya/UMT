import { anything, assert, func, integer, property, string } from "fast-check";

import { mapError } from "@/Error/mapError";
import {
  errorFunction,
  type Result,
  successFunction,
} from "@/Error/safeExecute";

describe("mapError properties", () => {
  it("replaces the error of a failure with the mapped error", async () => {
    await assert(
      property(
        anything(),
        func<[unknown], unknown>(anything()),
        (error, function_) => {
          const result = mapError(errorFunction(error), function_);
          expect(Object.entries(result)).toEqual([
            ["type", "error"],
            ["error", function_(error)],
          ]);
        },
      ),
    );
  });

  it("returns a success unchanged and does not call the function", async () => {
    await assert(
      property(anything(), (value) => {
        const result = successFunction(value);
        const function_ = vi.fn();
        expect(mapError(result, function_)).toBe(result);
        expect(function_).not.toHaveBeenCalled();
      }),
    );
  });

  it("maps two functions in a row like their composition", async () => {
    await assert(
      property(
        integer(),
        func<[number], string>(string()),
        func<[string], number>(integer()),
        (error, first, second) => {
          const result: Result<string, number> = errorFunction(error);
          expect(mapError(mapError(result, first), second)).toEqual(
            mapError(result, (input) => second(first(input))),
          );
        },
      ),
    );
  });

  it("equals the input when the function is the identity", async () => {
    await assert(
      property(anything(), (error) => {
        expect(mapError(errorFunction(error), (input) => input)).toEqual(
          errorFunction(error),
        );
      }),
    );
  });
});
