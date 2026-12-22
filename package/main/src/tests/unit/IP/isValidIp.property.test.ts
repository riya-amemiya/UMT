import {
  array,
  assert,
  constantFrom,
  integer,
  ipV4,
  oneof,
  property,
  string as stringArbitrary,
} from "fast-check";

import { isValidIp } from "@/IP/isValidIp";

const octet = integer({ min: 0, max: 255 });

describe("isValidIp properties", () => {
  it("accepts every dotted-quad address", async () => {
    await assert(
      property(ipV4(), (ip) => {
        expect(isValidIp(ip)).toBe(true);
      }),
    );
  });

  it("requires exactly four canonical decimal octets", async () => {
    await assert(
      property(
        array(
          oneof(
            { weight: 8, arbitrary: octet.map(String) },
            {
              weight: 1,
              arbitrary: constantFrom("256", "00", "01", "+1", "-0", "1e1"),
            },
            {
              weight: 1,
              arbitrary: stringArbitrary({ unit: "binary", maxLength: 3 }),
            },
          ),
          { minLength: 3, maxLength: 5 },
        ),
        (parts) => {
          const ip = parts.join(".");
          const octets = ip.split(".");
          expect(isValidIp(ip)).toBe(
            octets.length === 4 &&
              octets.every(
                (part) =>
                  String(Math.trunc(Number(part))) === part &&
                  Number(part) >= 0 &&
                  Number(part) <= 255,
              ),
          );
        },
      ),
    );
  });

  it("rejects a valid address with anything before or after it", async () => {
    await assert(
      property(
        ipV4(),
        constantFrom(" ", "\n", "\t", ".", "/24", ":80", "\u0000"),
        (ip, extra) => {
          expect(isValidIp(ip + extra)).toBe(false);
          expect(isValidIp(extra + ip)).toBe(false);
        },
      ),
    );
  });
});
