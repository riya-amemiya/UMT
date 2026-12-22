import {
  array,
  assert,
  constantFrom,
  integer,
  property,
  string as stringArbitrary,
  tuple,
} from "fast-check";

import { joinPath } from "@/URL/joinPath";

const name = stringArbitrary({ unit: "grapheme", minLength: 1 }).filter(
  (text) => !text.includes("/"),
);
const slashes = integer({ min: 0, max: 3 }).map((count) => "/".repeat(count));
// A segment made only of slashes is covered by the two failing properties.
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

  it("skips empty segments between names", async () => {
    await assert(
      property(
        array(name, { minLength: 1 }),
        array(name, { minLength: 1 }),
        integer({ min: 0, max: 3 }),
        (before, after, count) => {
          expect(
            joinPath(
              ...before,
              ...Array.from({ length: count }, () => ""),
              ...after,
            ),
          ).toBe([...before, ...after].join("/"));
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

  // joinPath("/", "a") returns "a"; "/a" is expected because the leading slash
  // of the first segment is preserved.
  it.fails("preserves the leading slash of a root segment", async () => {
    await assert(
      property(name, (text) => {
        expect(joinPath("/", text)).toBe(`/${text}`);
      }),
      { examples: [["a"]] },
    );
  });

  // joinPath("a", "/") returns "a"; "a/" is expected because the trailing slash
  // of the last segment is preserved.
  it.fails("preserves the trailing slash of a final slash segment", async () => {
    await assert(
      property(name, (text) => {
        expect(joinPath(text, "/")).toBe(`${text}/`);
      }),
      { examples: [["a"]] },
    );
  });
});
