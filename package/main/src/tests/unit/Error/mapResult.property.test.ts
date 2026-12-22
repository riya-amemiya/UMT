import { anything, assert, func, integer, property, string } from "fast-check";

import { mapResult } from "@/Error/mapResult";
import {
  errorFunction,
  type Result,
  successFunction,
} from "@/Error/safeExecute";

describe("mapResult properties", () => {
  it("replaces the value of a success with the mapped value", async () => {
    await assert(
      property(
        anything(),
        func<[unknown], unknown>(anything()),
        (value, function_) => {
          const result = mapResult(successFunction(value), function_);
          expect(Object.entries(result)).toEqual([
            ["type", "success"],
            ["value", function_(value)],
          ]);
        },
      ),
    );
  });

  it("returns an error unchanged and does not call the function", async () => {
    await assert(
      property(anything(), (error) => {
        const result = errorFunction(error);
        const function_ = vi.fn();
        expect(mapResult(result, function_)).toBe(result);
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
        (value, first, second) => {
          const result: Result<number, string> = successFunction(value);
          expect(mapResult(mapResult(result, first), second)).toEqual(
            mapResult(result, (input) => second(first(input))),
          );
        },
      ),
    );
  });

  it("equals the input when the function is the identity", async () => {
    await assert(
      property(anything(), (value) => {
        expect(mapResult(successFunction(value), (input) => input)).toEqual(
          successFunction(value),
        );
      }),
    );
  });
});
