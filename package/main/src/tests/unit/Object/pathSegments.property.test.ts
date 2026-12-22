import { array, assert, property, string } from "fast-check";

import { pathSegments } from "@/Object/pathSegments";

describe("pathSegments properties", () => {
  it("restores a dotted string when the segments are joined", async () => {
    await assert(
      property(array(string({ unit: "binary" })), (parts) => {
        const path = parts.join(".");
        const segments = pathSegments(path);
        expect(segments.join(".")).toBe(path);
        expect(segments.filter((segment) => segment.includes("."))).toEqual([]);
      }),
    );
  });

  it("splits joined segments that contain no dot back into the same segments", async () => {
    await assert(
      property(
        array(
          string({ unit: "binary" }).filter(
            (segment) => !segment.includes("."),
          ),
          { minLength: 1 },
        ),
        (segments) => {
          expect(pathSegments(segments.join("."))).toEqual(segments);
        },
      ),
    );
  });

  it("returns an array path as it is, dots included", async () => {
    await assert(
      property(array(string()), (segments) => {
        const before = [...segments];
        expect(pathSegments(segments)).toBe(segments);
        expect(segments).toEqual(before);
      }),
    );
  });
});
