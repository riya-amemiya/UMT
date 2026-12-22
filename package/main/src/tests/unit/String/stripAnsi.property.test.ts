import {
  array,
  assert,
  constantFrom,
  oneof,
  property,
  string,
  stringMatching,
  tuple,
} from "fast-check";

import { stripAnsi } from "@/String/stripAnsi";

const visibleText = string({ unit: "binary" }).map((text) =>
  text.replaceAll("\u001B", "").replaceAll("\u009B", ""),
);
const controlSequence = tuple(
  constantFrom("\u001B[", "\u009B"),
  stringMatching(/^[\d:;<=>?]{0,6}$/),
  stringMatching(/^[ -/]{0,2}$/),
  stringMatching(/^[@-~]$/),
).map((parts) => parts.join(""));
const operatingSystemCommand = tuple(
  string({ unit: "grapheme" }),
  constantFrom("\u0007", "\u001B\\"),
).map(([payload, terminator]) => `\u001B]${payload}${terminator}`);

describe("stripAnsi properties", () => {
  it("removes CSI and OSC sequences placed anywhere in a text", async () => {
    await assert(
      property(
        array(
          tuple(visibleText, oneof(controlSequence, operatingSystemCommand)),
        ),
        visibleText,
        (parts, tail) => {
          expect(
            stripAnsi(parts.map((part) => part.join("")).join("") + tail),
          ).toBe(parts.map(([text]) => text).join("") + tail);
        },
      ),
      {
        examples: [
          [
            [
              ["", "\u001B[31m"],
              ["red", "\u001B[0m"],
            ],
            "",
          ],
          [
            [
              ["", "\u001B]8;;https://example.com\u0007"],
              ["link", "\u001B]8;;\u001B\\"],
            ],
            "",
          ],
        ],
      },
    );
  });

  it("returns text without escape characters unchanged", async () => {
    await assert(
      property(visibleText, (text) => {
        expect(stripAnsi(text)).toBe(text);
      }),
    );
  });
});
