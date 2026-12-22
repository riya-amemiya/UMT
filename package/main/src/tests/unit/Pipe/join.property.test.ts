import {
  array,
  assert,
  constantFrom,
  integer,
  oneof,
  option,
  property,
  string,
} from "fast-check";

import { join } from "@/Pipe/join";
import { split } from "@/Pipe/split";
import { pipe } from "@/Tool/pipe";

const text = string({ unit: "binary" });

describe("join properties", () => {
  it("puts the separator between consecutive elements only", async () => {
    await assert(
      property(
        text,
        array(oneof(text, integer())),
        text,
        (first, rest, separator) => {
          let expected = first;
          for (const value of rest) {
            expected += separator + String(value);
          }
          expect(pipe([first, ...rest], join(separator))).toBe(expected);
        },
      ),
    );
  });

  it("uses a comma when the separator is omitted", async () => {
    await assert(
      property(array(text), (values) => {
        expect(pipe(values, join())).toBe(pipe(values, join(",")));
      }),
    );
  });

  it("writes null and undefined as empty strings", async () => {
    await assert(
      property(
        array(option(text, { nil: undefined })),
        constantFrom(null, undefined),
        text,
        (values, nullish, separator) => {
          expect(pipe([...values, nullish], join(separator))).toBe(
            pipe([...values.map((value) => value ?? ""), ""], join(separator)),
          );
        },
      ),
    );
  });

  it("is undone by split when no element contains the separator", async () => {
    await assert(
      property(
        array(
          string().filter((value) => !value.includes(",")),
          { minLength: 1 },
        ),
        (values) => {
          expect(pipe(values, join(","), split(","))).toEqual(values);
        },
      ),
    );
  });
});
