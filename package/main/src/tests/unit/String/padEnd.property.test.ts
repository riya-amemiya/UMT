import { assert, integer, nat, property, string } from "fast-check";

import { padEnd } from "@/String/padEnd";

const text = string({ unit: "grapheme" });
const targetLength = integer({ max: 60, min: -5 });

describe("padEnd properties", () => {
  it("agrees with String#padEnd", async () => {
    await assert(
      property(text, targetLength, text, (value, target, pad) => {
        expect(padEnd(value, target, pad)).toBe(value.padEnd(target, pad));
      }),
    );
  });

  it("reaches the target length exactly and keeps the text at the start", async () => {
    await assert(
      property(
        text,
        targetLength,
        string({ minLength: 1, unit: "grapheme" }),
        (value, target, pad) => {
          const padded = padEnd(value, target, pad);
          expect(padded).toHaveLength(Math.max(value.length, target));
          expect(padded.startsWith(value)).toBe(true);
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
          expect(padEnd(value, value.length + pad.length * times, pad)).toBe(
            value + pad.repeat(times),
          );
        },
      ),
    );
  });
});
