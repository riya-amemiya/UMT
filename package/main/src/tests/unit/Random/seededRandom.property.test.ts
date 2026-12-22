import {
  array,
  assert,
  boolean,
  integer,
  oneof,
  property,
  string as stringArbitrary,
} from "fast-check";

import { seededRandom } from "@/Random/seededRandom";

const numericSeed = integer({ min: 0, max: 0xff_ff_ff_ff });
const seed = oneof(numericSeed, stringArbitrary({ unit: "binary" }));

describe("seededRandom properties", () => {
  it("produces multiples of 2 ** -32 in [0, 1)", async () => {
    await assert(
      property(seed, (value) => {
        const random = seededRandom(value);
        for (let index = 0; index < 20; index++) {
          const scaled = random() * 2 ** 32;
          expect(Number.isInteger(scaled)).toBe(true);
          expect(scaled).toBeGreaterThanOrEqual(0);
          expect(scaled).toBeLessThan(2 ** 32);
        }
      }),
    );
  });

  it("repeats the stream of a seed whatever other generators do", async () => {
    await assert(
      property(
        seed,
        seed,
        array(boolean(), { maxLength: 50 }),
        (value, otherValue, turns) => {
          const random = seededRandom(value);
          const other = seededRandom(otherValue);
          const interleaved: number[] = [];
          for (const turn of turns) {
            if (turn) {
              interleaved.push(random());
            } else {
              other();
            }
          }
          const alone = seededRandom(value);
          expect(interleaved).toEqual(
            Array.from({ length: interleaved.length }, () => alone()),
          );
        },
      ),
    );
  });

  it("gives different streams to different 32-bit seeds", async () => {
    await assert(
      property(
        numericSeed,
        integer({ min: 1, max: 0xff_ff_ff_ff }),
        (value, distance) => {
          const random = seededRandom(value);
          const other = seededRandom((value + distance) % 2 ** 32);
          expect(Array.from({ length: 10 }, () => random())).not.toEqual(
            Array.from({ length: 10 }, () => other()),
          );
        },
      ),
    );
  });
});
