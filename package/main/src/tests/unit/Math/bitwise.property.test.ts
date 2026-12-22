import { assert, constantFrom, integer, property } from "fast-check";

import { bitwise } from "@/Math/bitwise";

describe("bitwise properties", () => {
  it("moves every bit of the 32-bit word by the rotation count", async () => {
    await assert(
      property(
        integer(),
        integer(),
        constantFrom("left" as const, "right" as const),
        (x, k, direction) => {
          const rotated = bitwise(x, k, direction);
          const offset = direction === "left" ? k : -k;
          for (let bit = 0; bit < 32; bit++) {
            const target = (((bit + offset) % 32) + 32) % 32;
            expect((rotated >>> target) & 1).toBe((x >>> bit) & 1);
          }
        },
      ),
    );
  });

  it("is undone by the opposite direction", async () => {
    await assert(
      property(integer(), integer(), (x, k) => {
        expect(bitwise(bitwise(x, k, "left"), k, "right")).toBe(x);
      }),
    );
  });

  it("treats a negative count as a rotation in the opposite direction", async () => {
    await assert(
      property(integer(), integer(), (x, k) => {
        expect(bitwise(x, -k, "left")).toBe(bitwise(x, k, "right"));
      }),
    );
  });

  it("composes rotations by adding the counts", async () => {
    await assert(
      property(integer(), integer(), integer(), (x, first, second) => {
        expect(bitwise(bitwise(x, first), second)).toBe(
          bitwise(x, first + second),
        );
      }),
    );
  });
});
