import { assert, constantFrom, integer, oneof, property } from "fast-check";

import { isPrivateIp } from "@/IP/isPrivateIp";

const octet = integer({ min: 0, max: 255 });

describe("isPrivateIp properties", () => {
  it("accepts exactly the RFC 1918 address blocks", async () => {
    await assert(
      property(
        oneof(constantFrom(9, 10, 11, 172, 192), octet),
        oneof(constantFrom(15, 16, 31, 32, 167, 168, 169), octet),
        octet,
        octet,
        (first, second, third, fourth) => {
          expect(isPrivateIp([first, second, third, fourth].join("."))).toBe(
            first === 10 ||
              (first === 172 && second >= 16 && second <= 31) ||
              (first === 192 && second === 168),
          );
        },
      ),
    );
  });
});
