import {
  array,
  assert,
  boolean,
  constant,
  date,
  dictionary,
  double,
  oneof,
  property,
  string,
} from "fast-check";

import { detectMode } from "@/String/formatString/detectMode";

const nonObject = oneof(
  string(),
  double(),
  boolean(),
  constant(null),
  date(),
  array(string()),
);
const record = dictionary(string(), oneof(string(), double()));
const value = oneof(nonObject, record, constant(undefined));

describe("detectMode properties", () => {
  it("uses a single plain object as named data", async () => {
    await assert(
      property(record, (data) => {
        const mode = detectMode(data, undefined, []);
        expect(mode.data).toBe(data);
        expect(mode.options).toEqual({});
      }),
    );
  });

  it("takes options from the second argument when it has formatters", async () => {
    await assert(
      property(record, string(), (data, locale) => {
        const options = { formatters: {}, locale };
        const mode = detectMode(data, options, []);
        expect(mode.data).toBe(data);
        expect(mode.options).toBe(options);
      }),
    );
  });

  it("lists all values when the first one is not a plain object", async () => {
    await assert(
      property(nonObject, value, array(value), (first, second, rest) => {
        expect(detectMode(first, second, rest)).toEqual({
          data: [first, ...(second === undefined ? [] : [second]), ...rest],
          options: {},
        });
      }),
    );
  });

  it("lists a leading object once further values follow", async () => {
    await assert(
      property(
        record,
        nonObject,
        array(value),
        array(value, { minLength: 1 }),
        (first, second, rest, others) => {
          expect(detectMode(first, second, rest).data).toEqual([
            first,
            second,
            ...rest,
          ]);
          expect(detectMode(first, undefined, others)).toEqual({
            data: [first, ...others],
            options: {},
          });
        },
      ),
    );
  });
});
