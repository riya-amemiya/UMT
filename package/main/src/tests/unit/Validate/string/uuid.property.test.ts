import {
  assert,
  constantFrom,
  integer,
  property,
  string,
  subarray,
  uuid as uuidArbitrary,
} from "fast-check";

import { string as stringValidator } from "@/Validate/string";
import { uuid } from "@/Validate/string/uuid";

describe("uuid properties", () => {
  it("accepts a UUID exactly when its version is in the list", async () => {
    await assert(
      property(
        uuidArbitrary({ version: [1, 2, 3, 4, 5, 6, 7] }),
        subarray([1, 2, 3, 4, 5, 6, 7]),
        string(),
        (value, versions, message) => {
          const isListed = versions.includes(Number(value.charAt(14)));
          expect(stringValidator([uuid(versions, message)])(value)).toEqual({
            validate: isListed,
            message: isListed ? "" : message,
            type: "string",
          });
        },
      ),
    );
  });

  it("accepts version 4 only when no version is given", async () => {
    await assert(
      property(uuidArbitrary({ version: [1, 2, 3, 4, 5, 6, 7] }), (value) => {
        expect(uuid().validate(value)).toBe(value.charAt(14) === "4");
      }),
    );
  });

  it("ignores letter case and allows the hyphens to be left out", async () => {
    await assert(
      property(uuidArbitrary({ version: 4 }), (value) => {
        expect(uuid().validate(value.toUpperCase())).toBe(true);
        expect(uuid().validate(value.replaceAll("-", ""))).toBe(true);
      }),
    );
  });

  it("rejects a UUID with one digit replaced, removed or added", async () => {
    await assert(
      property(
        uuidArbitrary({ version: 4 }),
        integer({ min: 0, max: 31 }),
        constantFrom("g", "z", " ", "\n", "٠", "é"),
        (value, index, character) => {
          const digits = value.replaceAll("-", "");
          const before = digits.slice(0, index);
          const after = digits.slice(index + 1);
          expect(uuid().validate(`${before}${character}${after}`)).toBe(false);
          expect(uuid().validate(`${before}${after}`)).toBe(false);
          expect(uuid().validate(`${digits}0`)).toBe(false);
          expect(uuid().validate(`${digits}${character}`)).toBe(false);
        },
      ),
    );
  });

  it("never lets an unknown version accept anything", async () => {
    await assert(
      property(
        uuidArbitrary(),
        constantFrom(0, 8, 9, -1, 4.5, 44, Number.NaN),
        (value, version) => {
          expect(uuid([version]).validate(value)).toBe(false);
        },
      ),
    );
  });
});
