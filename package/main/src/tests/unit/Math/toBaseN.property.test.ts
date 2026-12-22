import { assert, integer, maxSafeInteger, nat, property } from "fast-check";

import { toBaseN } from "@/Math/toBaseN";

const radix = integer({ min: 2, max: 36 });

describe("toBaseN properties", () => {
  it("writes digits that evaluate to the number in the requested base", async () => {
    await assert(
      property(maxSafeInteger(), radix, (value, base) => {
        const text = toBaseN(value, base);
        const digits = text.replace("-", "");
        let evaluated = 0n;
        for (const digit of digits) {
          const digitValue = "0123456789abcdefghijklmnopqrstuvwxyz".indexOf(
            digit,
          );
          expect(digitValue).toBeGreaterThanOrEqual(0);
          expect(digitValue).toBeLessThan(base);
          evaluated = evaluated * BigInt(base) + BigInt(digitValue);
        }
        expect(evaluated).toBe(BigInt(Math.abs(value)));
        expect(text.startsWith("-")).toBe(value < 0);
        expect(digits === "0" || !digits.startsWith("0")).toBe(true);
      }),
    );
  });

  it("uses base 2 by default", async () => {
    await assert(
      property(nat(), (value) => {
        expect(toBaseN(value)).toMatch(/^[01]+$/);
        expect(Number.parseInt(toBaseN(value), 2)).toBe(value);
      }),
    );
  });

  it("appends a zero when the number is multiplied by the base", async () => {
    await assert(
      property(integer({ min: 1 }), radix, (value, base) => {
        expect(toBaseN(value * base, base)).toBe(`${toBaseN(value, base)}0`);
      }),
    );
  });
});
