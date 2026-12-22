import { assert, integer, nat, property, string } from "fast-check";

import { padStart } from "@/String/padStart";

const text = string({ unit: "grapheme" });
const targetLength = integer({ max: 60, min: -5 });

describe("padStart properties", () => {
  it("agrees with String#padStart", async () => {
    await assert(
      property(text, targetLength, text, (value, target, pad) => {
        expect(padStart(value, target, pad)).toBe(value.padStart(target, pad));
      }),
    );
  });

  it("reaches the target length exactly and keeps the text at the end", async () => {
    await assert(
      property(
        text,
        targetLength,
        string({ minLength: 1, unit: "grapheme" }),
        (value, target, pad) => {
          const padded = padStart(value, target, pad);
          expect(padded).toHaveLength(Math.max(value.length, target));
          expect(padded.endsWith(value)).toBe(true);
        },
      ),
    );
  });

  it("repeats the pad string from its beginning", async () => {
    await assert(
      property(
        text,
        string({ minLength: 1, unit: "grapheme" }),
        nat(5),
        (value, pad, times) => {
          expect(padStart(value, value.length + pad.length * times, pad)).toBe(
            pad.repeat(times) + value,
          );
        },
      ),
    );
  });
});
