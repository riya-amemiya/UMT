import { assert, integer, property } from "fast-check";

import { isInRange } from "@/IP/isInRange";
import { longToIp } from "@/IP/longToIp";
import { parseCidr } from "@/IP/parseCidr";

const address = integer({ min: 0, max: 0xff_ff_ff_ff });
const prefixLength = integer({ min: 0, max: 32 });

describe("parseCidr properties", () => {
  it("returns the prefix and the address with its host bits cleared", async () => {
    await assert(
      property(address, prefixLength, (long, prefix) => {
        expect(parseCidr(`${longToIp(long)}/${prefix}`)).toEqual({
          networkAddress: longToIp(long - (long % 2 ** (32 - prefix))),
          prefixLength: prefix,
        });
      }),
    );
  });

  it("is idempotent and keeps the address inside the network", async () => {
    await assert(
      property(address, prefixLength, (long, prefix) => {
        const parsed = parseCidr(`${longToIp(long)}/${prefix}`);
        expect(
          parseCidr(`${parsed.networkAddress}/${parsed.prefixLength}`),
        ).toEqual(parsed);
        expect(
          isInRange(longToIp(long), parsed.networkAddress, parsed.prefixLength),
        ).toBe(true);
      }),
    );
  });
});
