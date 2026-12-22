import { anything, array, assert, object, property, string } from "fast-check";

import { once } from "@/Function/once";

describe("once properties", () => {
  it("returns the result of the first call to every later call", async () => {
    await assert(
      property(
        array(array(anything()), { minLength: 1 }),
        anything(),
        (calls, result) => {
          const received: unknown[][] = [];
          const onced = once((...parameters: unknown[]) => {
            received.push(parameters);
            return result;
          });
          for (const parameters of calls) {
            expect(onced(...parameters)).toBe(result);
          }
          expect(received).toEqual(calls.slice(0, 1));
        },
      ),
    );
  });

  it("forwards the receiver of the first call", async () => {
    await assert(
      property(object(), object(), (first, second) => {
        const onced = once(function (this: unknown) {
          return this;
        });
        expect(onced.call(first)).toBe(first);
        expect(onced.call(second)).toBe(first);
      }),
    );
  });

  it("does not run the function again after the first call throws", async () => {
    await assert(
      property(string(), array(anything()), (message, laterArguments) => {
        let callCount = 0;
        const onced = once((_value: unknown) => {
          callCount += 1;
          throw new Error(message);
        });
        expect(() => onced(undefined)).toThrow(new Error(message));
        for (const argument of laterArguments) {
          onced(argument);
        }
        expect(callCount).toBe(1);
      }),
    );
  });
});
