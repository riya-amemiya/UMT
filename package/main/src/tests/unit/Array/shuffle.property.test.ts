import { anything, array, assert, double, integer, property } from "fast-check";

import { shuffle } from "@/Array/shuffle";

const randomNumbers = array(
  double({ min: 0, max: 1, maxExcluded: true, noNaN: true }),
  { minLength: 1, maxLength: 20 },
);

const repeat = (numbers: number[]) => {
  let index = 0;
  return () => numbers[index++ % numbers.length];
};

describe("shuffle properties", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns a permutation and leaves the input untouched", async () => {
    await assert(
      property(array(anything()), randomNumbers, (values, randoms) => {
        vi.spyOn(Math, "random").mockImplementation(repeat(randoms));
        const items = values.map((value, id) => ({ id, value }));
        const snapshot = items.slice();
        const shuffled = shuffle(items);
        expect(shuffled).not.toBe(items);
        expect(shuffled.toSorted((a, b) => a.id - b.id)).toEqual(items);
        expect(items).toEqual(snapshot);
      }),
    );
  });

  it("returns the same order for the same random numbers", async () => {
    await assert(
      property(array(anything()), randomNumbers, (values, randoms) => {
        const random = vi.spyOn(Math, "random");
        random.mockImplementation(repeat(randoms));
        const shuffled = shuffle(values);
        random.mockImplementation(repeat(randoms));
        expect(shuffle(values)).toEqual(shuffled);
      }),
    );
  });

  it("gives every permutation the same weight over an even grid of random numbers", async () => {
    await assert(
      property(integer({ min: 1, max: 3 }), (size) => {
        const random = vi.spyOn(Math, "random");
        const counts = new Map<string, number>();
        // 6 is divisible by 1, 2 and 3, so every index is drawn equally often.
        for (let outcome = 0; outcome < 36; outcome++) {
          random.mockImplementation(
            repeat([
              ((outcome % 6) + 0.5) / 6,
              (Math.floor(outcome / 6) + 0.5) / 6,
            ]),
          );
          const order = shuffle([...new Array(size).keys()]).join();
          counts.set(order, (counts.get(order) ?? 0) + 1);
        }
        const permutations = [1, 2, 6][size - 1];
        expect([...counts.values()]).toEqual(
          new Array(permutations).fill(36 / permutations),
        );
      }),
    );
  });
});
