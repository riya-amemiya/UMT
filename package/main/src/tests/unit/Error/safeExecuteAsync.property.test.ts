import { anything, assert, boolean, property } from "fast-check";

import {
  errorFunction,
  safeExecute,
  successFunction,
} from "@/Error/safeExecute";
import { safeExecuteAsync } from "@/Error/safeExecuteAsync";

describe("safeExecuteAsync properties", () => {
  it("wraps the value whether the callback returns or resolves it", async () => {
    await assert(
      property(anything(), async (value) => {
        const expected = Object.entries(successFunction(value));
        expect(Object.entries(await safeExecuteAsync(() => value))).toEqual(
          expected,
        );
        expect(
          Object.entries(await safeExecuteAsync(() => Promise.resolve(value))),
        ).toEqual(expected);
      }),
    );
  });

  it("wraps the reason whether the callback throws or rejects with it", async () => {
    await assert(
      property(anything(), async (reason) => {
        const expected = Object.entries(errorFunction(reason));
        expect(
          Object.entries(
            await safeExecuteAsync<never, unknown>(() => {
              throw reason;
            }),
          ),
        ).toEqual(expected);
        expect(
          Object.entries(
            await safeExecuteAsync<never, unknown>(() =>
              Promise.reject(reason),
            ),
          ),
        ).toEqual(expected);
      }),
    );
  });

  it("agrees with safeExecute for synchronous callbacks", async () => {
    await assert(
      property(anything(), boolean(), async (value, isThrown) => {
        const callback = (): unknown => {
          if (isThrown) {
            throw value;
          }
          return value;
        };
        expect(Object.entries(await safeExecuteAsync(callback))).toEqual(
          Object.entries(safeExecute(callback)),
        );
      }),
    );
  });
});
