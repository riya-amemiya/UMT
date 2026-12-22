import {
  array,
  assert,
  integer,
  property,
  record,
  string as stringArbitrary,
} from "fast-check";

import { sortBy } from "@/Array/sortBy";

const items = array(
  record({
    age: integer({ min: 0, max: 4 }),
    name: stringArbitrary({ maxLength: 1 }),
  }),
  { maxLength: 150, size: "max" },
);

describe("sortBy properties", () => {
  it("matches the built-in stable sort for one key", async () => {
    await assert(
      property(items, (values) => {
        const sorted = sortBy(values, (item) => item.age);
        const expected = values.toSorted((a, b) => a.age - b.age);
        expect(sorted).toHaveLength(expected.length);
        for (const [index, item] of sorted.entries()) {
          expect(item).toBe(expected[index]);
        }
      }),
    );
  });

  it("equals sorting by the later key first and by the earlier key afterwards", async () => {
    await assert(
      property(items, (values) => {
        const sorted = sortBy(
          values,
          (item) => item.age,
          (item) => item.name,
        );
        const expected = sortBy(
          sortBy(values, (item) => item.name),
          (item) => item.age,
        );
        for (const [index, item] of sorted.entries()) {
          expect(item).toBe(expected[index]);
        }
      }),
    );
  });

  it("calls every selector once per element", async () => {
    await assert(
      property(items, (values) => {
        const selected: unknown[] = [];
        sortBy(values, (item) => {
          selected.push(item);
          return item.age;
        });
        expect(selected).toEqual(values);
      }),
    );
  });

  it("returns an equal copy without selectors and never mutates the input", async () => {
    await assert(
      property(items, (values) => {
        const snapshot = values.slice();
        const copy = sortBy(values);
        expect(copy).toEqual(snapshot);
        expect(copy).not.toBe(values);
        sortBy(values, (item) => item.name);
        expect(values).toEqual(snapshot);
      }),
    );
  });
});
