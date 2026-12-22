import { assert, integer, nat, property, tuple } from "fast-check";

import { xoshiro256 } from "@/Math/xoshiro256";

const word = nat(0xff_ff_ff_ff);
const state = tuple(word, word, word, word);

const rotateLeft = (value: bigint, count: bigint) =>
  BigInt.asUintN(32, (value << count) | (value >> (32n - count)));

describe("xoshiro256 properties", () => {
  it("draws the output word from the first and last state words", async () => {
    await assert(
      property(state, ([a, b, c, d]) => {
        const output = BigInt.asUintN(
          32,
          rotateLeft(BigInt.asUintN(32, BigInt(a) + BigInt(d)), 23n) +
            BigInt(a),
        );
        expect(xoshiro256([a, b, c, d]) * 2 ** 32).toBe(Number(output));
      }),
    );
  });

  it("advances the state linearly over exclusive or", async () => {
    await assert(
      property(state, state, (first, second) => {
        const combined: [number, number, number, number] = [
          first[0] ^ second[0],
          first[1] ^ second[1],
          first[2] ^ second[2],
          first[3] ^ second[3],
        ];
        const left: [number, number, number, number] = [...first];
        const right: [number, number, number, number] = [...second];
        xoshiro256(left);
        xoshiro256(right);
        xoshiro256(combined);
        expect(combined).toEqual(
          left.map((value, index) => value ^ right[index]),
        );
      }),
    );
  });

  it("never reaches the all-zero state from another state", async () => {
    await assert(
      property(
        state.filter((words) => words.some((value) => value !== 0)),
        nat(20),
        (words, steps) => {
          const current: [number, number, number, number] = [...words];
          for (let step = 0; step <= steps; step++) {
            xoshiro256(current);
          }
          expect(current.some((value) => value !== 0)).toBe(true);
        },
      ),
    );
  });

  it("repeats the sequence for equal states and stays inside the half-open range", async () => {
    await assert(
      property(
        state,
        integer({ min: -1_000_000, max: 1_000_000 }),
        integer({ min: 1, max: 1_000_000 }),
        (words, min, span) => {
          const first: [number, number, number, number] = [...words];
          const second: [number, number, number, number] = [...words];
          for (let step = 0; step < 5; step++) {
            const value = xoshiro256(first, min, min + span);
            expect(value).toBeGreaterThanOrEqual(min);
            expect(value).toBeLessThan(min + span);
            expect(xoshiro256(second, min, min + span)).toBe(value);
          }
        },
      ),
    );
  });
});
