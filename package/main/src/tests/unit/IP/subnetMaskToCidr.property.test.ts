import { assert, integer, property } from "fast-check";

import { cidrToSubnetMask } from "@/IP/cidrToSubnetMask";
import { longToIp } from "@/IP/longToIp";
import { subnetMaskToCidr } from "@/IP/subnetMaskToCidr";

const prefixLength = integer({ min: 0, max: 32 });

describe("subnetMaskToCidr properties", () => {
  it("reads the prefix length of the mask 2 ** 32 - 2 ** (32 - prefix)", async () => {
    await assert(
      property(prefixLength, (prefix) => {
        expect(subnetMaskToCidr(longToIp(2 ** 32 - 2 ** (32 - prefix)))).toBe(
          prefix,
        );
      }),
    );
  });

  it("inverts cidrToSubnetMask", async () => {
    await assert(
      property(prefixLength, (prefix) => {
        expect(subnetMaskToCidr(cidrToSubnetMask(prefix))).toBe(prefix);
      }),
    );
  });
});
