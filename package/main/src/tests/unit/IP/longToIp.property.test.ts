import { assert, integer, property } from "fast-check";

import { ipToLong } from "@/IP/ipToLong";
import { isValidIp } from "@/IP/isValidIp";
import { longToIp } from "@/IP/longToIp";

const address = integer({ min: 0, max: 0xff_ff_ff_ff });

describe("longToIp properties", () => {
  it("writes the base 256 digits of the number", async () => {
    await assert(
      property(address, (long) => {
        expect(longToIp(long)).toBe(
          [3, 2, 1, 0]
            .map((power) => Math.floor(long / 256 ** power) % 256)
            .join("."),
        );
      }),
    );
  });

  it("returns a valid address that ipToLong maps back", async () => {
    await assert(
      property(address, (long) => {
        expect(isValidIp(longToIp(long))).toBe(true);
        expect(ipToLong(longToIp(long))).toBe(long);
      }),
    );
  });
});
