import { array, assert, integer, property } from "fast-check";

import { ipToLong } from "@/IP/ipToLong";
import { longToIp } from "@/IP/longToIp";

const octet = integer({ min: 0, max: 255 });

describe("ipToLong properties", () => {
  it("weights the octets by descending powers of 256", async () => {
    await assert(
      property(octet, octet, octet, octet, (a, b, c, d) => {
        expect(ipToLong([a, b, c, d].join("."))).toBe(
          a * 256 ** 3 + b * 256 ** 2 + c * 256 + d,
        );
      }),
    );
  });

  it("is inverted by longToIp", async () => {
    await assert(
      property(array(octet, { minLength: 4, maxLength: 4 }), (octets) => {
        const ip = octets.join(".");
        expect(longToIp(ipToLong(ip))).toBe(ip);
      }),
    );
  });
});
