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

import { intersection } from "@/Validate/object/intersection";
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

describe("intersection properties", () => {
  it("accepts a value exactly when all of the validators do", async () => {
    await assert(
      property(array(validatorArbitrary()), anything(), (validators, value) => {
        const result = intersection(...validators)(value as never);
        expect(result.validate).toBe(
          validators.every((validator) => validator(value).validate),
        );
        expect(result.type).toBe(value);
      }),
    );
  });

  it("reports the message of the first validator that fails", async () => {
    await assert(
      property(array(validatorArbitrary()), anything(), (validators, value) => {
        expect(intersection(...validators)(value as never).message).toBe(
          validators.find((validator) => !validator(value).validate)?.(value)
            .message ?? "",
        );
      }),
    );
  });

  it("distributes over union", async () => {
    await assert(
      property(
        validatorArbitrary(),
        validatorArbitrary(),
        validatorArbitrary(),
        anything(),
        (first, second, third, value) => {
          expect(
            intersection(first, union(second, third))(value as never).validate,
          ).toBe(
            union(
              intersection(first, second),
              intersection(first, third),
            )(value as never).validate,
          );
        },
      ),
    );
  });
});
