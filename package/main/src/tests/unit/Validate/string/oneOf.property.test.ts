import { array, assert, property, shuffledSubarray, string } from "fast-check";

import { literal } from "@/Validate/literal";
import { union } from "@/Validate/object/union";
import { oneOf } from "@/Validate/string/oneOf";

describe("oneOf properties", () => {
  it("accepts exactly the members of the list", async () => {
    await assert(
      property(
        array(string({ unit: "grapheme", maxLength: 2 })),
        string({ unit: "grapheme", maxLength: 2 }),
        string(),
        (values, value, message) => {
          for (const candidate of [value, ...values]) {
            const isMember = values.includes(candidate);
            const result = oneOf(values, message)(candidate);
            expect(result.validate).toBe(isMember);
            expect(result.message).toBe(isMember ? "" : message);
            expect(result.type).toBe(candidate);
          }
        },
      ),
    );
  });

  it("agrees with a union of literals", async () => {
    await assert(
      property(
        array(string({ maxLength: 2 })),
        string({ maxLength: 2 }),
        (values, value) => {
          for (const candidate of [value, ...values]) {
            expect(oneOf(values)(candidate).validate).toBe(
              union(...values.map((member) => literal(member)))(
                candidate as never,
              ).validate,
            );
          }
        },
      ),
    );
  });

  it("depends neither on the order of the list nor on duplicates", async () => {
    const members = ["", "a", "A", "__proto__", "constructor", "size"];
    await assert(
      property(
        shuffledSubarray(members),
        string({ maxLength: 1 }),
        (values, value) => {
          for (const candidate of [value, ...members]) {
            expect(
              oneOf([...values.toReversed(), ...values])(candidate).validate,
            ).toBe(oneOf(values)(candidate).validate);
          }
        },
      ),
    );
  });

  it("keeps its own copy of the list", async () => {
    await assert(
      property(array(string()), string(), (values, value) => {
        const list = [...values];
        const validator = oneOf(list);
        const isAccepted = validator(value).validate;
        list.push(value);
        expect(validator(value).validate).toBe(isAccepted);
      }),
    );
  });
});
