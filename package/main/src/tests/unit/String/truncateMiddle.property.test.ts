import { assert, integer, nat, property, string } from "fast-check";

import { truncateMiddle } from "@/String/truncateMiddle";

const text = string({ unit: "grapheme" });

describe("truncateMiddle properties", () => {
  it("returns text that fits unchanged", async () => {
    await assert(
      property(text, nat(20), text, (value, spare, separator) => {
        expect(truncateMiddle(value, value.length + spare, separator)).toBe(
          value,
        );
      }),
    );
  });

  it("keeps a head and a tail around the separator, the head at most one longer", async () => {
    await assert(
      property(
        string({ minLength: 1 }),
        string({ minLength: 1 }),
        nat(1),
        string({ maxLength: 5, unit: "grapheme" }),
        text,
        (first, second, extra, separator, dropped) => {
          const size = Math.min(first.length, second.length);
          const head = first.slice(0, size);
          const tail = second.slice(extra, size);
          expect(
            truncateMiddle(
              `${head}${separator}${dropped}-${tail}`,
              size * 2 - extra + separator.length,
              separator,
            ),
          ).toBe(head + separator + tail);
        },
      ),
    );
  });

  it("has exactly the requested length once the text does not fit", async () => {
    await assert(
      property(
        text,
        integer({ max: 30, min: -5 }),
        string({ minLength: 1, unit: "grapheme" }),
        (value, length, separator) => {
          expect(truncateMiddle(value, length, separator)).toHaveLength(
            Math.min(Math.max(length, 0), value.length),
          );
        },
      ),
    );
  });

  it("cuts the separator when it does not fit", async () => {
    await assert(
      property(
        string({ minLength: 1, unit: "grapheme" }),
        text,
        nat(),
        (separator, filler, seed) => {
          const length = seed % (separator.length + 1);
          expect(
            truncateMiddle(separator + filler + separator, length, separator),
          ).toBe(separator.slice(0, length));
        },
      ),
    );
  });
});
