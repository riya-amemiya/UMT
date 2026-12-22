import {
  array,
  assert,
  constantFrom,
  mixedCase,
  oneof,
  property,
  string as stringArbitrary,
  uint8Array,
} from "fast-check";

import { decodeHex } from "@/Crypto/decodeHex";
import { encodeHex } from "@/Crypto/encodeHex";

describe("decodeHex properties", () => {
  it("restores any bytes encoded by encodeHex", async () => {
    await assert(
      property(uint8Array(), (bytes) => {
        expect([...decodeHex(encodeHex(bytes))]).toEqual([...bytes]);
      }),
    );
  });

  it("reads digits of either case and drops an unpaired last digit", async () => {
    await assert(
      property(
        mixedCase(
          stringArbitrary({ unit: constantFrom(..."0123456789abcdef") }),
        ),
        (digits) => {
          expect([...decodeHex(digits)]).toEqual(
            (digits.match(/../g) ?? []).map((pair) =>
              Number.parseInt(pair, 16),
            ),
          );
        },
      ),
    );
  });

  it("reads every code unit that is not a hex digit as zero", async () => {
    await assert(
      property(
        array(
          oneof(
            constantFrom(..."0123456789abcdefABCDEF"),
            stringArbitrary({ unit: "binary", minLength: 1, maxLength: 1 }),
          ),
        ),
        (characters) => {
          const input = characters.join("");
          expect([...decodeHex(input)]).toEqual([
            ...decodeHex(input.replaceAll(/[^\da-f]/gi, "0")),
          ]);
        },
      ),
    );
  });
});
