import { assert, integer, property, tuple } from "fast-check";

import { isInRange } from "@/IP/isInRange";
import { longToIp } from "@/IP/longToIp";

const address = integer({ min: 0, max: 0xff_ff_ff_ff });
const prefixLength = integer({ min: 0, max: 32 });

// The second address shares a random number of leading bits with the first,
// so that both outcomes occur for every prefix length.
const addressPair = tuple(address, address, integer({ min: 0, max: 31 })).map(
  ([left, noise, sharedBits]) => [left, (left ^ (noise >>> sharedBits)) >>> 0],
);

describe("isInRange properties", () => {
  it("accepts exactly the addresses in the same block of 2 ** (32 - prefix)", async () => {
    await assert(
      property(addressPair, prefixLength, ([remote, network], prefix) => {
        const size = 2 ** (32 - prefix);
        expect(isInRange(longToIp(remote), longToIp(network), prefix)).toBe(
          Math.floor(remote / size) === Math.floor(network / size),
        );
      }),
    );
  });

  it("does not depend on which address names the network", async () => {
    await assert(
      property(addressPair, prefixLength, ([left, right], prefix) => {
        expect(isInRange(longToIp(left), longToIp(right), prefix)).toBe(
          isInRange(longToIp(right), longToIp(left), prefix),
        );
      }),
    );
  });

  it("matches a longest prefix and every shorter one", async () => {
    await assert(
      property(addressPair, ([remote, network]) => {
        const matches = Array.from({ length: 33 }, (_, prefix) =>
          isInRange(longToIp(remote), longToIp(network), prefix),
        );
        expect(matches[0]).toBe(true);
        expect(matches[32]).toBe(remote === network);
        expect(matches.lastIndexOf(true) + 1).toBe(
          matches.filter(Boolean).length,
        );
      }),
    );
  });
});
