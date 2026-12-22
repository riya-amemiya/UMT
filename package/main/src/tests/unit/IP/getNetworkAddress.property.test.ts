import { assert, integer, property } from "fast-check";

import { cidrToSubnetMask } from "@/IP/cidrToSubnetMask";
import { getNetworkAddress } from "@/IP/getNetworkAddress";
import { longToIp } from "@/IP/longToIp";

const address = integer({ min: 0, max: 0xff_ff_ff_ff });
const prefixLength = integer({ min: 0, max: 32 });

describe("getNetworkAddress properties", () => {
  it("rounds the address down to a multiple of the network size", async () => {
    await assert(
      property(address, prefixLength, (long, prefix) => {
        const size = 2 ** (32 - prefix);
        expect(
          getNetworkAddress(longToIp(long), cidrToSubnetMask(prefix)),
        ).toBe(Math.floor(long / size) * size);
      }),
    );
  });

  it("maps a network address to itself", async () => {
    await assert(
      property(address, prefixLength, (long, prefix) => {
        const mask = cidrToSubnetMask(prefix);
        const network = getNetworkAddress(longToIp(long), mask);
        expect(getNetworkAddress(longToIp(network), mask)).toBe(network);
      }),
    );
  });
});
