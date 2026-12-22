import {
  anything,
  assert,
  boolean,
  func,
  property,
  string,
  tuple,
} from "fast-check";

import { nullable } from "@/Validate/object/nullable";

const validatorArbitrary = () =>
  tuple(func<[unknown], boolean>(boolean()), string()).map(
    ([isAccepted, message]) =>
      (value: unknown) => ({
        validate: isAccepted(value),
        message: isAccepted(value) ? "" : message,
        type: value,
      }),
  );

describe("nullable properties", () => {
  it("accepts null whatever the wrapped validator says", async () => {
    await assert(
      property(validatorArbitrary(), (validator) => {
        expect(nullable(validator)(null)).toEqual({
          validate: true,
          message: "",
          type: "null",
        });
      }),
    );
  });

  it("widens the wrapped validator by null only", async () => {
    await assert(
      property(validatorArbitrary(), anything(), (validator, value) => {
        const result = nullable(validator)(value);
        expect(result.validate).toBe(
          value === null || validator(value).validate,
        );
        expect(result.message).toBe(
          value === null ? "" : validator(value).message,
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
            undefined,
          ],
        ],
      },
    );
  });

  it("never calls the wrapped validator with null", async () => {
    await assert(
      property(anything(), (value) => {
        const received: unknown[] = [];
        const validator = nullable((candidate: unknown) => {
          received.push(candidate);
          return { validate: true, message: "", type: candidate };
        });
        validator(null);
        validator(value);
        expect(received).toHaveLength(value === null ? 0 : 1);
        expect(received.every((candidate) => Object.is(candidate, value))).toBe(
          true,
        );
      }),
    );
  });
});
