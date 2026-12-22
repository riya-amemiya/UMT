import {
  anything,
  array,
  assert,
  boolean,
  func,
  property,
  string,
  tuple,
} from "fast-check";

import { union } from "@/Validate/object/union";

const validatorArbitrary = () =>
  tuple(func<[unknown], boolean>(boolean()), string()).map(
    ([isAccepted, message]) =>
      (value: unknown) => ({
        validate: isAccepted(value),
        message: isAccepted(value) ? "" : message,
        type: value,
      }),
  );

describe("union properties", () => {
  it("accepts a value exactly when one of the validators does", async () => {
    await assert(
      property(array(validatorArbitrary()), anything(), (validators, value) => {
        const result = union(...validators)(value);
        expect(result.validate).toBe(
          validators.some((validator) => validator(value).validate),
        );
        expect(result.type).toBe(value);
      }),
    );
  });

  it("reports the message of the last validator when all of them fail", async () => {
    await assert(
      property(array(validatorArbitrary()), anything(), (validators, value) => {
        const result = union(...validators)(value);
        expect(result.message).toBe(
          result.validate ? "" : (validators.at(-1)?.(value).message ?? ""),
        );
      }),
    );
  });

  it("is commutative, associative and idempotent in its verdict", async () => {
    await assert(
      property(
        validatorArbitrary(),
        validatorArbitrary(),
        validatorArbitrary(),
        anything(),
        (first, second, third, value) => {
          const { validate } = union(first, second, third)(value);
          expect(union(third, second, first)(value).validate).toBe(validate);
          expect(union(union(first, second), third)(value).validate).toBe(
            validate,
          );
          expect(union(first, first)(value).validate).toBe(
            first(value).validate,
          );
        },
      ),
    );
  });
});
