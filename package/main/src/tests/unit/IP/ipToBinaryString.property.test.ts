import { array, assert, integer, property } from "fast-check";

import { ipToBinaryString } from "@/IP/ipToBinaryString";

const octet = integer({ min: 0, max: 255 });

describe("ipToBinaryString properties", () => {
  it("writes each octet as eight binary digits", async () => {
    await assert(
      property(array(octet, { minLength: 4, maxLength: 4 }), (octets) => {
        const binary = ipToBinaryString(octets.join("."));
        expect(binary).toMatch(/^[01]{32}$/);
        expect(
          (binary.match(/.{8}/g) ?? []).map((bits) => Number.parseInt(bits, 2)),
        ).toEqual(octets);
      }),
    );
  });
});
