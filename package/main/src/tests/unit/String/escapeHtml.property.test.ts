import { assert, constantFrom, oneof, property, string } from "fast-check";

import { escapeHtml } from "@/String/escapeHtml";
import { unescapeHtml } from "@/String/unescapeHtml";

const special = constantFrom("&", "<", ">", '"', "'", "`", "/");
const markup = string({
  unit: oneof(special, string({ maxLength: 1, minLength: 1 })),
});

describe("escapeHtml properties", () => {
  it("leaves no special character outside an entity", async () => {
    await assert(
      property(markup, (text) => {
        expect(
          escapeHtml(text).replaceAll(
            /&(?:amp|lt|gt|quot|#39|#x60|#x2F);/g,
            "",
          ),
        ).not.toMatch(/["&'/<>`]/);
      }),
    );
  });

  it("is reversed by unescapeHtml", async () => {
    await assert(
      property(oneof(markup, string({ unit: "binary" })), (text) => {
        expect(unescapeHtml(escapeHtml(text))).toBe(text);
      }),
      { examples: [["&lt;"], ["&amp;amp;"]] },
    );
  });

  it("escapes each piece of a text on its own", async () => {
    await assert(
      property(markup, markup, (left, right) => {
        expect(escapeHtml(left + right)).toBe(
          escapeHtml(left) + escapeHtml(right),
        );
      }),
    );
  });

  it("keeps text without special characters unchanged", async () => {
    await assert(
      property(
        string({ unit: "grapheme" }).map((text) =>
          text.replaceAll(/["&'/<>`]/g, ""),
        ),
        (text) => {
          expect(escapeHtml(text)).toBe(text);
        },
      ),
    );
  });
});
