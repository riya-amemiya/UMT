import {
  anything,
  assert,
  func,
  integer,
  oneof,
  property,
  string,
} from "fast-check";

import { flatMapResult } from "@/Error/flatMapResult";
import { mapResult } from "@/Error/mapResult";
import {
  errorFunction,
  type Result,
  successFunction,
} from "@/Error/safeExecute";

const resultArbitrary = oneof(
  integer().map((value): Result<number, string> => successFunction(value)),
  string().map((error): Result<number, string> => errorFunction(error)),
);
const stepArbitrary = func<[number], Result<number, string>>(resultArbitrary);

describe("flatMapResult properties", () => {
  it("returns the result of the function for a success", async () => {
    await assert(
      property(integer(), stepArbitrary, (value, step) => {
        expect(flatMapResult(successFunction(value), step)).toEqual(
          step(value),
        );
      }),
    );
  });

  it("returns an error unchanged and does not call the function", async () => {
    await assert(
      property(anything(), (error) => {
        const result = errorFunction(error);
        const step = vi.fn();
        expect(flatMapResult(result, step)).toBe(result);
        expect(step).not.toHaveBeenCalled();
      }),
    );
  });

  it("equals the input when the function is successFunction", async () => {
    await assert(
      property(resultArbitrary, (result) => {
        expect(
          flatMapResult(result, (value) => successFunction(value)),
        ).toEqual(result);
      }),
    );
  });

  it("is associative", async () => {
    await assert(
      property(
        resultArbitrary,
        stepArbitrary,
        stepArbitrary,
        (result, first, second) => {
          expect(flatMapResult(flatMapResult(result, first), second)).toEqual(
            flatMapResult(result, (value) =>
              flatMapResult(first(value), second),
            ),
          );
        },
      ),
    );
  });

  it("equals mapResult when the function always succeeds", async () => {
    await assert(
      property(
        resultArbitrary,
        func<[number], string>(string()),
        (result, function_) => {
          expect(
            flatMapResult(result, (value) => successFunction(function_(value))),
          ).toEqual(mapResult(result, function_));
        },
      ),
    );
  });
});
