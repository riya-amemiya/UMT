import { array, assert, integer, property } from "fast-check";

import { getIpClass } from "@/IP/getIpClass";

const octet = integer({ min: 0, max: 255 });
const lastThreeOctets = array(octet, { minLength: 3, maxLength: 3 });

describe("getIpClass properties", () => {
  it("follows the leading bits of the first octet", async () => {
    await assert(
      property(
        integer({ min: 1, max: 255 }),
        lastThreeOctets,
        (first, rest) => {
          const [leadingOnes] = first.toString(2).padStart(8, "0").split("0");
          expect(getIpClass([first, ...rest].join("."))).toBe(
            "ABCDE"[Math.min(leadingOnes.length, 4)],
          );
        },
      ),
    );
  });

  it("returns an empty string for the reserved 0.0.0.0/8 network", async () => {
    await assert(
      property(lastThreeOctets, (rest) => {
        expect(getIpClass([0, ...rest].join("."))).toBe("");
      }),
    );
  });

  it("returns an empty string unless there are exactly four parts", async () => {
    await assert(
      property(
        array(octet, { maxLength: 8 }).filter((parts) => parts.length !== 4),
        (parts) => {
          expect(getIpClass(parts.join("."))).toBe("");
        },
      ),
    );
  });

  it("returns an empty string when the first octet is out of range", async () => {
    await assert(
      property(
        integer().filter((first) => first < 0 || first > 255),
        lastThreeOctets,
        (first, rest) => {
          expect(getIpClass([first, ...rest].join("."))).toBe("");
        },
      ),
    );
  });
});
