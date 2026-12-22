import {
  anything,
  array,
  assert,
  constantFrom,
  integer,
  nat,
  oneof,
  property,
  string,
  tuple,
} from "fast-check";

import { getValue } from "@/String/formatString/getValue";

const key = string({ minLength: 1, unit: "grapheme" })
  .map((text) => text.replaceAll(/[.[\]]/g, ""))
  .filter((text) => text !== "");
const singleLineKey = key.filter((text) => !/[\n\r\u2028\u2029]/.test(text));

describe("getValue properties", () => {
  it("follows a dotted path to the value stored there", async () => {
    await assert(
      property(array(key, { minLength: 1 }), anything(), (keys, leaf) => {
        let data = leaf;
        for (const name of [...keys].reverse()) {
          data = { [name]: data };
        }
        expect(getValue(data, keys.join("."))).toBe(leaf);
      }),
    );
  });

  it("counts array indices from either end", async () => {
    await assert(
      property(
        singleLineKey,
        key,
        array(anything(), { minLength: 1 }),
        nat(),
        (list, name, items, seed) => {
          const index = seed % items.length;
          const data = {
            [list]: items.map((item) => ({ [name]: item })),
          };
          expect(getValue(data, `${list}[${index}].${name}`)).toBe(
            items[index],
          );
          expect(
            getValue(data, `${list}[${index - items.length}].${name}`),
          ).toBe(items[index]);
        },
      ),
    );
  });

  // Returns undefined for { "\n": [7] } and "\n[0]" instead of 7, although the
  // path "\n" finds the array: the index pattern does not match line breaks.
  it.fails("reads an array index after a key with a line break", async () => {
    await assert(
      property(
        constantFrom("\n", "\r", "\u2028", "\u2029"),
        integer(),
        (list, item) => {
          expect(getValue({ [list]: [item] }, `${list}[0]`)).toBe(item);
        },
      ),
      { examples: [["\n", 7]] },
    );
  });

  it("returns undefined for an index outside the array", async () => {
    await assert(
      property(key, array(integer()), nat(100), (list, items, distance) => {
        expect(
          getValue({ [list]: items }, `${list}[${items.length + distance}]`),
        ).toBeUndefined();
        expect(
          getValue(
            { [list]: items },
            `${list}[${-items.length - 1 - distance}]`,
          ),
        ).toBeUndefined();
      }),
    );
  });

  it("returns undefined for keys of prototype-less data that do not exist", async () => {
    await assert(
      property(key, array(key), (name, rest) => {
        expect(
          getValue(Object.create(null), [name, ...rest].join(".")),
        ).toBeUndefined();
      }),
    );
  });

  it("returns undefined for a path that continues past a primitive", async () => {
    await assert(
      property(
        key,
        tuple(oneof(string(), integer(), constantFrom(null, undefined)), key),
        nat(5),
        (name, [primitive, next], index) => {
          const data = { [name]: primitive };
          expect(getValue(data, `${name}.${next}`)).toBeUndefined();
          expect(getValue(data, `${name}.length`)).toBeUndefined();
          expect(getValue(data, `${name}[${index}]`)).toBeUndefined();
        },
      ),
    );
  });
});
