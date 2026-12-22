import { anything, assert, property } from "fast-check";

import { matchResult } from "@/Error/matchResult";
import { errorFunction, successFunction } from "@/Error/safeExecute";

describe("matchResult properties", () => {
  it("returns what onSuccess returns for the value of a success", async () => {
    await assert(
      property(anything(), anything(), (value, output) => {
        const received: unknown[] = [];
        const onError = vi.fn();
        expect(
          matchResult(successFunction(value), {
            onError,
            onSuccess: (input) => {
              received.push(input);
              return output;
            },
          }),
        ).toBe(output);
        expect(received).toHaveLength(1);
        expect(received[0]).toBe(value);
        expect(onError).not.toHaveBeenCalled();
      }),
    );
  });

  it("returns what onError returns for the error of a failure", async () => {
    await assert(
      property(anything(), anything(), (error, output) => {
        const received: unknown[] = [];
        const onSuccess = vi.fn();
        expect(
          matchResult(errorFunction(error), {
            onError: (input) => {
              received.push(input);
              return output;
            },
            onSuccess,
          }),
        ).toBe(output);
        expect(received).toHaveLength(1);
        expect(received[0]).toBe(error);
        expect(onSuccess).not.toHaveBeenCalled();
      }),
    );
  });

  it("rebuilds the result from the two constructors", async () => {
    await assert(
      property(anything(), (content) => {
        for (const result of [
          successFunction(content),
          errorFunction(content),
        ]) {
          expect(
            matchResult(result, {
              onError: (error) => errorFunction(error),
              onSuccess: (value) => successFunction(value),
            }),
          ).toEqual(result);
        }
      }),
    );
  });
});
