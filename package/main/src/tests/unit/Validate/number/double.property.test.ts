import {
  assert,
  double as doubleArbitrary,
  property,
  string,
} from "fast-check";

import { double } from "@/Validate/number/double";
import { integer } from "@/Validate/number/integer";

describe("double properties", () => {
  it("accepts exactly the finite numbers with a fractional part", async () => {
    await assert(
      property(doubleArbitrary(), (value) => {
        expect(double().validate(value)).toBe(
          Number.isFinite(value) && Math.trunc(value) !== value,
        );
      }),
    );
  });

  it("splits the finite numbers with integer", async () => {
    await assert(
      property(
        doubleArbitrary({ noNaN: true, noDefaultInfinity: true }),
        string(),
        (value, message) => {
          expect(double(message).validate(value)).toBe(
            !integer().validate(value),
          );
          expect(double(message).message).toBe(message);
        },
      ),
    );
  });
});
