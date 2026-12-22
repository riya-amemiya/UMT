import { assert, integer, property } from "fast-check";

import { cidrToSubnetMask } from "@/IP/cidrToSubnetMask";

describe("cidrToSubnetMask properties", () => {
  it("writes the prefix as ones followed by zeros in four octets", async () => {
    await assert(
      property(integer({ min: 0, max: 32 }), (prefix) => {
        const octets = cidrToSubnetMask(prefix).split(".");
        expect(octets).toHaveLength(4);
        expect(
          octets
            .map((octet) => Number(octet).toString(2).padStart(8, "0"))
            .join(""),
        ).toBe("1".repeat(prefix) + "0".repeat(32 - prefix));
      }),
    );
  });
});
