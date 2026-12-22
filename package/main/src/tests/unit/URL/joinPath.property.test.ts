import {
  array,
  assert,
  constantFrom,
  integer,
  oneof,
  property,
  string as stringArbitrary,
  tuple,
} from "fast-check";

import { joinPath } from "@/URL/joinPath";

const name = stringArbitrary({ unit: "grapheme", minLength: 1 }).filter(
  (text) => !text.includes("/"),
);
const slashes = integer({ min: 0, max: 3 }).map((count) => "/".repeat(count));
// Segments made only of slashes have properties of their own.
const segment = stringArbitrary({
  unit: constantFrom("a", "b", ".", "/"),
}).filter((text) => !/^\/+$/.test(text));

describe("joinPath properties", () => {
  it("puts one slash between names however many slashes surround them", async () => {
    await assert(
      property(
        array(tuple(slashes, name, slashes), { minLength: 1 }),
        (parts) => {
          const [first] = parts[0];
          const last = parts[parts.length - 1][2];
          expect(joinPath(...parts.map((part) => part.join("")))).toBe(
            first + parts.map((part) => part[1]).join("/") + last,
          );
        },
      ),
    );
  });

  it("skips segments that are empty or only slashes between names", async () => {
    await assert(
      property(
        array(name, { minLength: 1 }),
        array(name, { minLength: 1 }),
        array(slashes),
        (before, after, skipped) => {
          expect(joinPath(...before, ...skipped, ...after)).toBe(
            [...before, ...after].join("/"),
          );
        },
      ),
    );
  });

  it("returns a single segment unchanged", async () => {
    await assert(
      property(stringArbitrary({ unit: "binary" }), (text) => {
        expect(joinPath(text)).toBe(text);
      }),
    );
  });

  it("is associative for segments that are not only slashes", async () => {
    await assert(
      property(segment, segment, segment, (first, second, third) => {
        const joined = joinPath(first, second, third);
        expect(joinPath(joinPath(first, second), third)).toBe(joined);
        expect(joinPath(first, joinPath(second, third))).toBe(joined);
      }),
    );
  });

  it("preserves a first and a last segment of slashes only", async () => {
    await assert(
      property(
        slashes,
        array(name, { minLength: 1 }),
        slashes,
        (leading, names, trailing) => {
          expect(joinPath(leading, ...names, trailing)).toBe(
            leading + names.join("/") + trailing,
          );
        },
      ),
      {
        examples: [
          ["/", ["a"], ""],
          ["", ["a"], "/"],
        ],
      },
    );
  });

  it("joins roots to one root", async () => {
    await assert(
      property(integer({ min: 1, max: 5 }), (count) => {
        const roots = Array.from({ length: count }, () => "/");
        expect(joinPath(...roots)).toBe("/");
        expect(joinPath("", ...roots)).toBe("/");
        expect(joinPath(...roots, "")).toBe("/");
        expect(joinPath("", ...roots.map(() => ""))).toBe("");
      }),
    );
  });

  it("is associative for names and roots", async () => {
    const nameOrRoot = oneof(constantFrom("/"), name);
    await assert(
      property(nameOrRoot, nameOrRoot, nameOrRoot, (first, second, third) => {
        const joined = joinPath(first, second, third);
        expect(joinPath(joinPath(first, second), third)).toBe(joined);
        expect(joinPath(first, joinPath(second, third))).toBe(joined);
      }),
    );
  });
});
