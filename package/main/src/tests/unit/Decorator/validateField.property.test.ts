import {
  anything,
  array,
  assert,
  boolean,
  constantFrom,
  oneof,
  property,
  record,
  string as stringArbitrary,
} from "fast-check";

import { validateField } from "@/Decorator/validateField";

const value = oneof(constantFrom(null, undefined), anything());
const outcomes = array(
  record({ passes: boolean(), message: stringArbitrary() }),
);

describe("validateField properties", () => {
  it("returns the message of the first failing rule unless the value is excused", async () => {
    await assert(
      property(
        outcomes,
        boolean(),
        boolean(),
        value,
        (rules, optional, nullable, input) => {
          const excused =
            (optional && input === undefined) || (nullable && input === null);
          expect(
            validateField(
              {
                rules: rules.map(({ passes, message }) => ({
                  validate: () => passes,
                  message,
                })),
                optional,
                nullable,
              },
              input,
            ),
          ).toBe(
            excused ? undefined : rules.find(({ passes }) => !passes)?.message,
          );
        },
      ),
    );
  });

  it("passes the value to the rules in order and stops at the first failure", async () => {
    await assert(
      property(outcomes, anything(), (rules, input) => {
        const calls: { index: number; received: unknown }[] = [];
        validateField(
          {
            rules: rules.map(({ passes, message }, index) => ({
              validate: (received) => {
                calls.push({ index, received });
                return passes;
              },
              message,
            })),
            optional: false,
            nullable: false,
          },
          input,
        );
        const firstFailure = rules.findIndex(({ passes }) => !passes);
        expect(calls).toHaveLength(
          firstFailure === -1 ? rules.length : firstFailure + 1,
        );
        for (const [index, call] of calls.entries()) {
          expect(call.index).toBe(index);
          expect(call.received).toBe(input);
        }
      }),
    );
  });
});
