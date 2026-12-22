import { assert, integer, property } from "fast-check";

import { cidrToLong } from "@/IP/cidrToLong";

const prefixLength = integer({ min: 0, max: 32 });

describe("cidrToLong properties", () => {
  it("leaves 2 ** (32 - prefix) addresses above the mask", async () => {
    await assert(
      property(prefixLength, (prefix) => {
        expect(cidrToLong(prefix) + 2 ** (32 - prefix)).toBe(2 ** 32);
      }),
    );
  });

  it("adds exactly the next lower bit when the prefix grows by one", async () => {
    await assert(
      property(integer({ min: 0, max: 31 }), (prefix) => {
        expect(cidrToLong(prefix + 1) - cidrToLong(prefix)).toBe(
          2 ** (31 - prefix),
        );
      }),
    );
  });
});
