import { array, assert, oneof, property, string } from "fast-check";

import { sanitizeString } from "@/String/sanitizeString";

const isAllowed = (char: string) =>
  ["\t", "\n", "\r"].includes(char) || (char >= " " && char <= "~");

describe("sanitizeString properties", () => {
  it("keeps exactly tabs, line breaks and printable ASCII, in order", async () => {
    await assert(
      property(
        array(
          oneof(string({ unit: "binary" }), string({ unit: "binary-ascii" })),
        ),
        (parts) => {
          const text = parts.join("");
          expect(sanitizeString(text)).toBe(
            [...text].filter((char) => isAllowed(char)).join(""),
          );
        },
      ),
    );
  });

  it("returns printable ASCII text unchanged", async () => {
    await assert(
      property(string(), (text) => {
        expect(sanitizeString(text)).toBe(text);
      }),
    );
  });

  it("is idempotent", async () => {
    await assert(
      property(string({ unit: "binary" }), (text) => {
        expect(sanitizeString(sanitizeString(text))).toBe(sanitizeString(text));
      }),
    );
  });
});
