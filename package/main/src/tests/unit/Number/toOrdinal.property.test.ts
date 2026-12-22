import { assert, maxSafeNat, nat, property } from "fast-check";

import { toOrdinal } from "@/Number/toOrdinal";

const pluralRules = new Intl.PluralRules("en", { type: "ordinal" });
const suffixes = new Map([
  ["one", "st"],
  ["two", "nd"],
  ["few", "rd"],
  ["other", "th"],
]);

describe("toOrdinal properties", () => {
  it("uses the suffix of the English ordinal plural category", async () => {
    await assert(
      property(maxSafeNat(), (value) => {
        expect(toOrdinal(value)).toBe(
          `${value}${suffixes.get(pluralRules.select(value))}`,
        );
      }),
    );
  });

  it("depends only on the last two digits", async () => {
    await assert(
      property(nat(99), nat(1_000_000), (value, hundreds) => {
        expect(toOrdinal(hundreds * 100 + value).slice(-2)).toBe(
          toOrdinal(value).slice(-2),
        );
      }),
    );
  });
});
