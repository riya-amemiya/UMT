import {
  anything,
  assert,
  boolean,
  func,
  property,
  string,
  tuple,
} from "fast-check";

import { optional } from "@/Validate/object/optional";

const validatorArbitrary = () =>
  tuple(func<[unknown], boolean>(boolean()), string()).map(
    ([isAccepted, message]) =>
      (value: unknown) => ({
        validate: isAccepted(value),
        message: isAccepted(value) ? "" : message,
        type: value,
      }),
  );

describe("optional properties", () => {
  it("accepts undefined whatever the wrapped validator says", async () => {
    await assert(
      property(validatorArbitrary(), (validator) => {
        expect(optional(validator)(undefined)).toEqual({
          validate: true,
          message: "",
          type: "undefined",
        });
      }),
    );
  });

  it("widens the wrapped validator by undefined only", async () => {
    await assert(
      property(validatorArbitrary(), anything(), (validator, value) => {
        const result = optional(validator)(value);
        expect(result.validate).toBe(
          value === undefined || validator(value).validate,
        );
        expect(result.message).toBe(
          value === undefined ? "" : validator(value).message,
        );
      }),
      {
        examples: [
          [
            (value: unknown) => ({
              validate: false,
              message: "no",
              type: value,
            }),
            null,
          ],
        ],
      },
    );
  });

  it("exposes the wrapped validator so that it can be unwrapped", async () => {
    await assert(
      property(validatorArbitrary(), (validator) => {
        expect(optional(validator).inner).toBe(validator);
        expect(optional(validator).isOptional).toBe(true);
      }),
    );
  });

  it("never calls the wrapped validator with undefined", async () => {
    await assert(
      property(anything(), (value) => {
        const received: unknown[] = [];
        const validator = optional((candidate: unknown) => {
          received.push(candidate);
          return { validate: true, message: "", type: candidate };
        });
        validator(undefined);
        validator(value);
        expect(received).toHaveLength(value === undefined ? 0 : 1);
        expect(received.every((candidate) => Object.is(candidate, value))).toBe(
          true,
        );
      }),
    );
  });
});
