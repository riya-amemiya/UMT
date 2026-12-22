import { assert, nat, property, string } from "fast-check";

import { truncate } from "@/String/truncate";

const text = string({ unit: "grapheme" });

describe("truncate properties", () => {
  it("returns text that fits unchanged", async () => {
    await assert(
      property(text, nat(20), text, (value, spare, suffix) => {
        expect(truncate(value, value.length + spare, suffix)).toBe(value);
      }),
    );
  });

  it("keeps the first length code units and appends the suffix otherwise", async () => {
    await assert(
      property(
        text,
        string({ minLength: 1, unit: "grapheme" }),
        text,
        (head, tail, suffix) => {
          expect(truncate(head + tail, head.length, suffix)).toBe(
            head + suffix,
          );
        },
      ),
    );
  });

  it("appends three dots by default", async () => {
    await assert(
      property(
        text,
        string({ minLength: 1, unit: "grapheme" }),
        (head, tail) => {
          expect(truncate(head + tail, head.length)).toBe(`${head}...`);
        },
      ),
    );
  });
});
