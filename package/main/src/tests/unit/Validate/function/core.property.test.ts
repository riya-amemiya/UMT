import {
  anything,
  array,
  assert,
  func as functionArbitrary,
  integer,
  oneof,
  property,
  string,
} from "fast-check";

import { func } from "@/Validate/function";
import { number } from "@/Validate/number";
import { string as stringValidator } from "@/Validate/string";

describe("func properties", () => {
  it("accepts exactly the callable values", async () => {
    await assert(
      property(
        oneof(functionArbitrary(anything()), anything()),
        string(),
        (value, message) => {
          const isCallable = typeof value === "function";
          const result = func(undefined, message)(value as never);
          expect(result.validate).toBe(isCallable);
          expect(result.message).toBe(isCallable ? "" : message);
          expect(result.type).toBe(value);
        },
      ),
    );
  });

  it("implements a wrapper that behaves like the original function", async () => {
    await assert(
      property(
        functionArbitrary<unknown[], number>(integer()),
        array(anything()),
        (original, callArguments) => {
          expect(func().implement(original)(...callArguments)).toBe(
            original(...callArguments),
          );
        },
      ),
    );
  });

  it("calls the implementation only when every input is valid", async () => {
    await assert(
      property(
        oneof(string(), anything()),
        oneof(integer(), anything()),
        (first, second) => {
          let calls = 0;
          const wrapped = func({
            input: [
              stringValidator([], "first must be a string"),
              number([], "second must be a number"),
            ],
          }).implement(() => {
            calls += 1;
            return calls;
          });
          const run = () => wrapped(first as never, second as never);
          if (typeof first !== "string") {
            expect(run).toThrow(new TypeError("first must be a string"));
          } else if (typeof second === "number") {
            expect(run()).toBe(1);
          } else {
            expect(run).toThrow(new TypeError("second must be a number"));
          }
          expect(calls).toBe(
            typeof first === "string" && typeof second === "number" ? 1 : 0,
          );
        },
      ),
    );
  });

  it("returns the output only when the output validator accepts it", async () => {
    await assert(
      property(oneof(string(), anything()), (output) => {
        const run = func({
          output: stringValidator([], "output must be a string"),
        }).implement(() => output as string);
        if (typeof output === "string") {
          expect(run()).toBe(output);
        } else {
          expect(run).toThrow(new TypeError("output must be a string"));
        }
      }),
    );
  });

  it("refuses to implement a value that is not callable", async () => {
    await assert(
      property(anything(), string(), (value, message) => {
        expect(() =>
          func(undefined, message).implement(value as never),
        ).toThrow(TypeError);
      }),
    );
  });
});
