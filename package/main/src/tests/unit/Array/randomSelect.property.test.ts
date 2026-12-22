import { anything, array, assert, double, nat, property } from "fast-check";

import { randomSelect } from "@/Array/randomSelect";

const items = array(anything(), { maxLength: 40, size: "max" }).map((values) =>
  values.map((value, id) => ({ id, value })),
);
const offset = double({ min: 0, max: 1, maxExcluded: true, noNaN: true });

// The golden ratio sequence covers [0, 1) evenly, so the search for an unused
// index always ends.
const goldenRatioSequence = (start: number) => {
  let current = start;
  return () => {
    current = (current + 0.618_033_988_749_894_9) % 1;
    return current;
  };
};

describe("randomSelect properties", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("selects min(count, length) different positions by default", async () => {
    await assert(
      property(items, nat(60), offset, (values, count, start) => {
        vi.spyOn(Math, "random").mockImplementation(goldenRatioSequence(start));
        const selected = randomSelect(values, count);
        expect(selected).toHaveLength(Math.min(count, values.length));
        expect(new Set(selected).size).toBe(selected.length);
        for (const item of selected) {
          expect(values[item.id]).toBe(item);
        }
      }),
    );
  });

  it("selects count elements of a non-empty array when duplicates are allowed", async () => {
    await assert(
      property(
        items.filter((values) => values.length > 0),
        nat(60),
        offset,
        (values, count, start) => {
          vi.spyOn(Math, "random").mockImplementation(
            goldenRatioSequence(start),
          );
          const selected = randomSelect(values, count, true);
          expect(selected).toHaveLength(count);
          for (const item of selected) {
            expect(values[item.id]).toBe(item);
          }
        },
      ),
    );
  });

  // randomSelect([], 3, true) returns [undefined, undefined, undefined].
  it.fails("selects nothing from an empty array when duplicates are allowed", async () => {
    await assert(
      property(nat(60), (count) => {
        expect(randomSelect([], count, true)).toHaveLength(0);
      }),
      { examples: [[3]] },
    );
  });

  it("selects nothing from an empty array by default", async () => {
    await assert(
      property(nat(60), (count) => {
        expect(randomSelect([], count)).toHaveLength(0);
      }),
    );
  });

  it("does not mutate the input", async () => {
    await assert(
      property(items, nat(60), (values, count) => {
        const snapshot = values.slice();
        randomSelect(values, count);
        randomSelect(values, count, values.length > 0);
        expect(values).toEqual(snapshot);
      }),
    );
  });
});
