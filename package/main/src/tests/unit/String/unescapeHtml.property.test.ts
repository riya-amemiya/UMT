import {
  array,
  assert,
  constantFrom,
  integer,
  oneof,
  property,
  string,
  tuple,
} from "fast-check";

import { escapeHtml } from "@/String/escapeHtml";
import { unescapeHtml } from "@/String/unescapeHtml";

const safeCodePoint = oneof(
  constantFrom(0x09, 0x0a, 0x0d),
  integer({ max: 0x7e, min: 0x20 }),
  integer({ max: 0xd7_ff, min: 0xa0 }),
  integer({ max: 0x10_ff_ff, min: 0xe0_00 }),
);
const unsafeCodePoint = oneof(
  integer({ max: 0x08, min: 0 }),
  constantFrom(0x0b, 0x0c),
  integer({ max: 0x1f, min: 0x0e }),
  integer({ max: 0x9f, min: 0x7f }),
  integer({ max: 0xdf_ff, min: 0xd8_00 }),
  integer({ max: 0xff_ff_ff, min: 0x11_00_00 }),
);

const namedReference = constantFrom(
  ["&amp;", "&"],
  ["&lt;", "<"],
  ["&gt;", ">"],
  ["&quot;", '"'],
  ["&#39;", "'"],
  ["&#x27;", "'"],
  ["&#x2F;", "/"],
  ["&#x60;", "`"],
  ["&#x3D;", "="],
);

describe("unescapeHtml properties", () => {
  it("decodes the entities of special characters anywhere in a text", async () => {
    await assert(
      property(
        array(
          tuple(
            string({ unit: "grapheme" }).map((text) =>
              text.replaceAll("&", ""),
            ),
            namedReference,
          ),
        ),
        (parts) => {
          expect(
            unescapeHtml(
              parts.map(([text, [entity]]) => text + entity).join(""),
            ),
          ).toBe(parts.map(([text, [, char]]) => text + char).join(""));
        },
      ),
    );
  });

  it("decodes decimal and hexadecimal references to safe code points", async () => {
    await assert(
      property(
        safeCodePoint,
        string(),
        string({ unit: "grapheme" }).map((text) => text.replaceAll("&", "")),
        (codePoint, before, after) => {
          const prefix = before.replaceAll("&", "");
          const expected = prefix + String.fromCodePoint(codePoint) + after;
          const hex = codePoint.toString(16);
          expect(unescapeHtml(`${prefix}&#${codePoint};${after}`)).toBe(
            expected,
          );
          expect(unescapeHtml(`${prefix}&#x${hex};${after}`)).toBe(expected);
          expect(
            unescapeHtml(`${prefix}&#x${hex.toUpperCase()};${after}`),
          ).toBe(expected);
        },
      ),
    );
  });

  it("keeps references to unsafe code points as they are", async () => {
    await assert(
      property(unsafeCodePoint, (codePoint) => {
        const decimal = `&#${codePoint};`;
        const hexadecimal = `&#x${codePoint.toString(16)};`;
        expect(unescapeHtml(decimal)).toBe(decimal);
        expect(unescapeHtml(hexadecimal)).toBe(hexadecimal);
      }),
    );
  });

  it("removes a single level of escaping", async () => {
    await assert(
      property(
        string({
          unit: constantFrom("&", "<", ">", '"', "'", "`", "/", "lt;", "あ"),
        }),
        (text) => {
          expect(unescapeHtml(escapeHtml(escapeHtml(text)))).toBe(
            escapeHtml(text),
          );
        },
      ),
    );
  });

  it("keeps text without ampersands unchanged", async () => {
    await assert(
      property(
        string({ unit: "binary" }).map((text) => text.replaceAll("&", "")),
        (text) => {
          expect(unescapeHtml(text)).toBe(text);
        },
      ),
    );
  });
});
