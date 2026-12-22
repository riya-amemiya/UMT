import {
  anything,
  array,
  assert,
  constantFrom,
  integer,
  map as mapArbitrary,
  oneof,
  property,
} from "fast-check";

import { zipToMap } from "@/Map/zipToMap";

const keys = array(
  oneof(
    integer({ min: 0, max: 5 }),
    constantFrom<unknown>("0", Number.NaN, null, undefined),
  ),
);

describe("zipToMap properties", () => {
  it("restores a Map from its keys and values", async () => {
    await assert(
      property(mapArbitrary(anything(), anything()), (source) => {
        const result = zipToMap([...source.keys()], [...source.values()]);
        expect([...result]).toEqual([...source]);
      }),
    );
  });

  it("maps every key to the value at its last position within the shorter length", async () => {
    await assert(
      property(keys, array(anything()), (names, values) => {
        const result = zipToMap(names, values);
        const used = names.slice(0, values.length);
        expect([...result.keys()]).toEqual([...new Set(used)]);
        for (const [name, value] of result) {
          expect(value).toBe(
            values[used.findLastIndex((other) => Object.is(other, name))],
          );
        }
      }),
    );
  });

  it("ignores the elements beyond the shorter array", async () => {
    await assert(
      property(
        keys,
        array(anything()),
        array(anything(), { minLength: 1 }),
        (names, values, extra) => {
          const length = Math.min(names.length, values.length);
          const expected = zipToMap(
            names.slice(0, length),
            values.slice(0, length),
          );
          expect(
            zipToMap(
              [...names.slice(0, length), ...extra],
              values.slice(0, length),
            ),
          ).toEqual(expected);
          expect(
            zipToMap(names.slice(0, length), [
              ...values.slice(0, length),
              ...extra,
            ]),
          ).toEqual(expected);
        },
      ),
    );
  });
});
