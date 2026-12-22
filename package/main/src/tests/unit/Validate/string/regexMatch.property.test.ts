import {
  assert,
  constantFrom,
  integer,
  nat,
  property,
  string,
  stringMatching,
} from "fast-check";

import { string as stringValidator } from "@/Validate/string";
import { regexMatch } from "@/Validate/string/regexMatch";

describe("regexMatch properties", () => {
  it("accepts strings generated from the pattern", async () => {
    await assert(
      property(
        stringMatching(/^[A-Z]{2}-\d{1,4}(?:\.[a-z]+)?$/),
        string(),
        (value, message) => {
          expect(
            stringValidator([
              regexMatch(/^[A-Z]{2}-\d{1,4}(?:\.[a-z]+)?$/, message),
            ])(value),
          ).toEqual({ validate: true, message: "", type: "string" });
        },
      ),
    );
  });

  it("agrees with a hand-written matcher for non-global patterns", async () => {
    await assert(
      property(
        string({ unit: constantFrom("a", "A", "b", "B", "\n") }),
        integer({ min: 0, max: 4 }),
        string(),
        (value, count, message) => {
          expect(
            stringValidator([regexMatch(new RegExp(`^a{${count}}$`), message)])(
              value,
            ).message,
          ).toBe(value === "a".repeat(count) ? "" : message);
          expect(regexMatch(/b/i).validate(value)).toBe(
            value.toLowerCase().includes("b"),
          );
        },
      ),
    );
  });

  it("gives the same answer when it is called twice", async () => {
    await assert(
      property(string(), constantFrom("g", "y"), (value, flag) => {
        const { validate } = regexMatch(new RegExp("a", flag));
        expect(validate(`a${value}`)).toBe(true);
        expect(validate(`a${value}`)).toBe(true);
      }),
      { examples: [["", "g"]] },
    );
  });

  it("neither reads nor changes lastIndex of the pattern", async () => {
    await assert(
      property(
        string({ unit: constantFrom("a", "b") }),
        constantFrom("", "g", "y", "gy"),
        nat(5),
        (value, flags, lastIndex) => {
          const pattern = new RegExp("a", flags);
          pattern.lastIndex = lastIndex;
          expect(regexMatch(pattern).validate(value)).toBe(
            flags.includes("y") ? value.startsWith("a") : value.includes("a"),
          );
          expect(pattern.lastIndex).toBe(lastIndex);
        },
      ),
    );
  });
});
