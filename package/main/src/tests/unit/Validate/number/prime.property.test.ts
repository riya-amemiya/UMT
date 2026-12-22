import { assert, integer, property, string } from "fast-check";

import { number } from "@/Validate/number";
import { prime } from "@/Validate/number/prime";

const countDivisors = (value: number) => {
  let count = 0;
  for (let divisor = 1; divisor <= value; divisor++) {
    if (value % divisor === 0) {
      count += 1;
    }
  }
  return count;
};

describe("prime properties", () => {
  it("accepts exactly the integers with two divisors", async () => {
    await assert(
      property(
        integer({ min: -100, max: 2000 }),
        string(),
        (value, message) => {
          const isPrime = countDivisors(value) === 2;
          expect(prime(message).validate(value)).toBe(isPrime);
          expect(number([prime(message)])(value).message).toBe(
            isPrime ? "" : message,
          );
        },
      ),
    );
  });
});
