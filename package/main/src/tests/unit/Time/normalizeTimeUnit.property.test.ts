import { assert, constantFrom, property } from "fast-check";

import { normalizeTimeUnit } from "@/Time/normalizeTimeUnit";

describe("normalizeTimeUnit properties", () => {
  const pairs = constantFrom(
    ["milliseconds", "ms"] as const,
    ["seconds", "s"] as const,
    ["minutes", "m"] as const,
    ["hours", "h"] as const,
  );

  it("sends both spellings of a unit to the same long and short form", async () => {
    await assert(
      property(pairs, constantFrom(0, 1), ([long, short], spelling) => {
        const unit = [long, short][spelling];
        expect(normalizeTimeUnit(unit, "long")).toBe(long);
        expect(normalizeTimeUnit(unit, "short")).toBe(short);
      }),
    );
  });

  it("is idempotent and loses nothing between the two forms", async () => {
    await assert(
      property(pairs, constantFrom(0, 1), (pair, spelling) => {
        const long = normalizeTimeUnit(pair[spelling], "long");
        const short = normalizeTimeUnit(pair[spelling], "short");
        expect(normalizeTimeUnit(long, "long")).toBe(long);
        expect(normalizeTimeUnit(short, "short")).toBe(short);
        expect(normalizeTimeUnit(long, "short")).toBe(short);
        expect(normalizeTimeUnit(short, "long")).toBe(long);
      }),
    );
  });
});
