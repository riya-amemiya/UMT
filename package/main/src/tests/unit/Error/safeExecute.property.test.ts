import { anything, assert, property } from "fast-check";

import {
  errorFunction,
  safeExecute,
  successFunction,
} from "@/Error/safeExecute";

describe("errorFunction properties", () => {
  it("holds any error by reference in a result tagged as error", async () => {
    await assert(
      property(anything(), (error) => {
        const result = errorFunction(error);
        expect(Object.keys(result).toSorted()).toEqual(["error", "type"]);
        expect(result.type).toBe("error");
        expect(result.error).toBe(error);
      }),
    );
  });
});

describe("successFunction properties", () => {
  it("holds any value by reference in a result tagged as success", async () => {
    await assert(
      property(anything(), (value) => {
        const result = successFunction(value);
        expect(Object.keys(result).toSorted()).toEqual(["type", "value"]);
        expect(result.type).toBe("success");
        expect(result.value).toBe(value);
      }),
    );
  });
});

describe("safeExecute properties", () => {
  it("wraps the return value of the callback, which is called once", async () => {
    await assert(
      property(anything(), (value) => {
        const callback = vi.fn(() => value);
        const result = safeExecute(callback);
        expect(result).toEqual(successFunction(value));
        expect(callback).toHaveBeenCalledTimes(1);
      }),
    );
  });

  it("wraps anything that the callback throws, nullish values included", async () => {
    await assert(
      property(anything(), (reason) => {
        const result = safeExecute<never, unknown>(() => {
          throw reason;
        });
        expect(Object.entries(result)).toEqual(
          Object.entries(errorFunction(reason)),
        );
      }),
    );
  });

  it("returns a result that the callback returns without unwrapping it", async () => {
    await assert(
      property(anything(), (reason) => {
        const inner = errorFunction(reason);
        expect(safeExecute(() => inner)).toEqual({
          type: "success",
          value: inner,
        });
      }),
    );
  });
});
