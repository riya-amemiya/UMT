import {
  array,
  assert,
  constantFrom,
  emailAddress,
  integer,
  ipV4,
  ipV6,
  oneof,
  property,
  string,
} from "fast-check";

import { parseEmail, type ParseEmailLevel } from "@/Validate/parseEmail";

const levels: ParseEmailLevel[] = [
  "basic",
  "rfc822",
  "rfc2822",
  "rfc5321",
  "rfc5322",
];

const commentFreeLevels: ParseEmailLevel[] = ["basic", "rfc2822", "rfc5321"];
const plusLevels: ParseEmailLevel[] = ["basic", "rfc5321", "rfc5322"];
const modernLevels: ParseEmailLevel[] = ["rfc5321", "rfc5322"];
const olderLevels: ParseEmailLevel[] = ["rfc822", "rfc2822"];

// RFC 5321 limits the whole address to 256 characters, which emailAddress()
// can exceed.
const shortEmail = () => emailAddress().filter((email) => email.length <= 256);

const splitEmail = (email: string) => ({
  local: email.slice(0, email.lastIndexOf("@")),
  domain: email.slice(email.lastIndexOf("@") + 1),
});

describe("parseEmail properties", () => {
  it("accepts and splits ordinary addresses without a plus at every level", async () => {
    await assert(
      property(shortEmail(), constantFrom(...levels), (address, level) => {
        const email = address.replaceAll("+", "-");
        expect(parseEmail({ email, options: { level } })).toEqual({
          valid: true,
          parts: splitEmail(email),
        });
      }),
    );
  });

  it("accepts a plus anywhere in the local part from RFC 5321 on", async () => {
    await assert(
      property(shortEmail(), constantFrom(...plusLevels), (email, level) => {
        expect(parseEmail({ email, options: { level } })).toEqual({
          valid: true,
          parts: splitEmail(email),
        });
      }),
      { examples: [["+a+@example.com", "rfc5321"]] },
    );
  });

  // "+" is an ordinary atom character in RFC 822 and RFC 2822. The rfc822
  // level rejects it everywhere, rfc2822 at both ends of the local part.
  it.fails("accepts a plus in the local part at the older RFC levels", async () => {
    await assert(
      property(shortEmail(), constantFrom(...olderLevels), (email, level) => {
        expect(parseEmail({ email, options: { level } }).valid).toBe(true);
      }),
      { examples: [["a+b@example.com", "rfc822"]] },
    );
  });

  it("returns parts exactly for valid input, and they rebuild the address", async () => {
    await assert(
      property(
        oneof(
          emailAddress(),
          string(),
          string({ unit: constantFrom("a", "1", "@", ".", "-", "+", " ") }),
        ),
        constantFrom(...commentFreeLevels),
        (email, level) => {
          const { valid, parts } = parseEmail({ email, options: { level } });
          expect(valid).toBe(parts !== undefined);
          expect(parts ? `${parts.local}@${parts.domain}` : email).toBe(email);
        },
      ),
    );
  });

  it("rejects text without an at sign and doubled at signs", async () => {
    await assert(
      property(
        string({ unit: "grapheme" }),
        emailAddress(),
        constantFrom(...levels),
        (text, address, level) => {
          for (const email of [
            text.replaceAll("@", ""),
            address.replace("@", ""),
            address.replace("@", "@@"),
          ]) {
            expect(parseEmail({ email, options: { level } }).valid).toBe(false);
          }
        },
      ),
    );
  });

  it("limits the local part to 64 characters at every RFC level", async () => {
    await assert(
      property(
        integer({ min: 1, max: 130 }),
        constantFrom(...olderLevels, ...modernLevels),
        (length, level) => {
          expect(
            parseEmail({
              email: `${"a".repeat(length)}@example.com`,
              options: { level },
            }).valid,
          ).toBe(length <= 64);
        },
      ),
      {
        examples: [
          [64, "rfc5321"],
          [65, "rfc5321"],
        ],
      },
    );
  });

  it("limits a domain label to 63 characters and an address to 320", async () => {
    await assert(
      property(
        integer({ min: 1, max: 130 }),
        integer({ min: 300, max: 340 }),
        constantFrom(...levels),
        (labelLength, totalLength, level) => {
          expect(
            parseEmail({
              email: `user@${"a".repeat(labelLength)}.com`,
              options: { level },
            }).valid,
          ).toBe(labelLength <= 63);
          expect(
            parseEmail({
              email: "@example.com".padStart(totalLength, "a"),
              options: { level: "basic" },
            }).valid,
          ).toBe(totalLength <= 320);
        },
      ),
      {
        examples: [
          [63, 320, "basic"],
          [64, 321, "basic"],
        ],
      },
    );
  });

  it("skips comments and spaces around the parts only at levels that allow them", async () => {
    await assert(
      property(
        shortEmail().map((email) => splitEmail(email.replaceAll("+", "-"))),
        string({ maxLength: 10 }).map((text) => text.replaceAll(/[()\\]/g, "")),
        constantFrom(...levels),
        (parts, comment, level) => {
          expect(
            parseEmail({
              email: `(${comment})${parts.local} (${comment})@ ${parts.domain}(${comment})`,
              options: { level },
            }),
          ).toEqual(
            level === "rfc822" || level === "rfc5322"
              ? { valid: true, parts }
              : { valid: false },
          );
        },
      ),
    );
  });

  it("accepts a quoted local part only at levels that define it", async () => {
    await assert(
      property(
        array(
          oneof(
            string({ minLength: 1, maxLength: 1 }).filter(
              (character) => !['"', "\\", "."].includes(character),
            ),
            constantFrom('\\"', "\\\\", "\\@", "\\ "),
          ),
          { maxLength: 20 },
        ),
        constantFrom(...levels),
        (units, level) => {
          const local = `"${units.join("")}"`;
          expect(
            parseEmail({ email: `${local}@example.com`, options: { level } }),
          ).toEqual(
            level === "basic" || level === "rfc2822"
              ? { valid: false }
              : { valid: true, parts: { local, domain: "example.com" } },
          );
        },
      ),
    );
  });

  // The rfc5321 level forbids ".." in the whole address, but the RFC 5321
  // Quoted-string allows any dots. rfc822 and rfc5322 accept the same address.
  it.fails("accepts consecutive dots inside quotes at the RFC 5321 level", async () => {
    await assert(
      property(
        integer({ min: 2, max: 20 }).map((count) => ".".repeat(count)),
        (dots) => {
          expect(
            parseEmail({
              email: `"a${dots}b"@example.com`,
              options: { level: "rfc5321" },
            }).valid,
          ).toBe(true);
        },
      ),
      { examples: [[".."]] },
    );
  });

  it("accepts IPv4 and hexadecimal IPv6 literals only from RFC 5321 on", async () => {
    await assert(
      property(
        oneof(
          ipV4(),
          ipV6()
            .filter((address) => !address.includes("."))
            .map((address) => `IPv6:${address}`),
        ),
        constantFrom(...levels),
        (address, level) => {
          const domain = `[${address}]`;
          expect(
            parseEmail({ email: `user@${domain}`, options: { level } }),
          ).toEqual(
            level === "rfc5321" || level === "rfc5322"
              ? { valid: true, parts: { local: "user", domain } }
              : { valid: false },
          );
        },
      ),
    );
  });

  // RFC 5321 IPv6v4-full and IPv6v4-comp allow a dotted IPv4 tail, but the
  // pattern has no "." after "IPv6:" and rejects the address.
  it.fails("accepts IPv6 literals that end in an IPv4 address", async () => {
    await assert(
      property(ipV4(), constantFrom(...modernLevels), (address, level) => {
        expect(
          parseEmail({
            email: `user@[IPv6:::ffff:${address}]`,
            options: { level },
          }).valid,
        ).toBe(true);
      }),
      { examples: [["1.2.3.4", "rfc5321"]] },
    );
  });
});
