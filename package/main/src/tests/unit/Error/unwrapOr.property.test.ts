import { anything, assert, func, property } from "fast-check";

import { mapResult } from "@/Error/mapResult";
import { errorFunction, successFunction } from "@/Error/safeExecute";
import { unwrapOr } from "@/Error/unwrapOr";

describe("unwrapOr properties", () => {
  it("returns the value of a success, nullish values included", async () => {
    await assert(
      property(anything(), anything(), (value, fallback) => {
        expect(unwrapOr(successFunction(value), fallback)).toBe(value);
      }),
    );
  });

  it("returns the default value for any error", async () => {
    await assert(
      property(anything(), anything(), (error, fallback) => {
        expect(unwrapOr(errorFunction(error), fallback)).toBe(fallback);
      }),
    );
  });

  it("gives the same value when the function is applied before or after unwrapping", async () => {
    await assert(
      property(
        anything(),
        anything(),
        func<[unknown], unknown>(anything()),
        (content, fallback, function_) => {
          for (const result of [
            successFunction(content),
            errorFunction(content),
          ]) {
            expect(
              unwrapOr(mapResult(result, function_), function_(fallback)),
            ).toBe(function_(unwrapOr(result, fallback)));
          }
        },
      ),
    );
  });
});
