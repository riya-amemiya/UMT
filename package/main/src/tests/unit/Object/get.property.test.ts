import {
  anything,
  array,
  assert,
  constantFrom,
  property,
  string,
} from "fast-check";

import { get } from "@/Object/get";

const nest = (path: string[], value: unknown): unknown =>
  path.reduceRight((inner, key) => ({ [key]: inner }), value);

const path = array(string(), { minLength: 1, maxLength: 5 });

describe("get properties", () => {
  it("returns the value stored at the path", async () => {
    await assert(
      property(
        path,
        anything().filter((value) => value !== undefined),
        anything(),
        (segments, value, fallback) => {
          expect(get(nest(segments, value), segments, fallback)).toBe(value);
        },
      ),
    );
  });

  it("reads a dotted string like the array of its segments", async () => {
    await assert(
      property(
        array(
          string().filter((segment) => !segment.includes(".")),
          { minLength: 1, maxLength: 5 },
        ),
        anything(),
        (segments, value) => {
          expect(get(nest(segments, value), segments.join("."))).toBe(value);
        },
      ),
    );
  });

  it("returns the default value when the path resolves to undefined", async () => {
    await assert(
      property(path, anything(), (segments, fallback) => {
        expect(get(nest(segments, undefined), segments, fallback)).toBe(
          fallback,
        );
      }),
    );
  });

  it("returns the default value when the path goes through null or undefined", async () => {
    await assert(
      property(
        array(string(), { maxLength: 4 }),
        constantFrom(null, undefined),
        path,
        anything(),
        (segments, stop, rest, fallback) => {
          expect(
            get(nest(segments, stop), [...segments, ...rest], fallback),
          ).toBe(fallback);
        },
      ),
    );
  });

  it("returns the default value when a segment that Object.prototype does not define is missing", async () => {
    await assert(
      property(
        array(string(), { maxLength: 4 }),
        string().filter((segment) => !(segment in {})),
        array(string(), { maxLength: 3 }),
        anything(),
        (segments, missing, rest, fallback) => {
          expect(
            get(nest(segments, {}), [...segments, missing, ...rest], fallback),
          ).toBe(fallback);
        },
      ),
    );
  });
});
