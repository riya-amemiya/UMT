import { anything, array, assert, double, nat, property } from "fast-check";

import { shuffle2DArray } from "@/Array/shuffle2DArray";

const rows = array(array(anything(), { maxLength: 6 }), { maxLength: 6 });
const randomNumbers = array(
  double({ min: 0, max: 1, maxExcluded: true, noNaN: true }),
  { minLength: 1, maxLength: 20 },
);

const repeat = (numbers: number[]) => {
  let index = 0;
  return () => numbers[index++ % numbers.length];
};

describe("shuffle2DArray properties", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps the length of every row", async () => {
    await assert(
      property(rows, (matrix) => {
        expect(shuffle2DArray(matrix).map((row) => row.length)).toEqual(
          matrix.map((row) => row.length),
        );
      }),
    );
  });

  it("moves every cell exactly once and leaves the input untouched", async () => {
    await assert(
      property(rows, randomNumbers, (matrix, randoms) => {
        vi.spyOn(Math, "random").mockImplementation(repeat(randoms));
        const cells = matrix.map((row, rowIndex) =>
          row.map((value, column) => ({ id: rowIndex * 10 + column, value })),
        );
        const snapshot = cells.map((row) => row.slice());
        expect(
          shuffle2DArray(cells)
            .flat()
            .sort((a, b) => a.id - b.id),
        ).toEqual(cells.flat());
        expect(cells).toEqual(snapshot);
      }),
    );
  });

  it("puts every cell in every position equally often over an even grid of random numbers", async () => {
    await assert(
      property(nat(3), nat(3), (first, second) => {
        const size = Math.min(first + second, 3);
        const ids = [...new Array(size).keys()];
        const matrix = [ids.slice(0, first), ids.slice(first)];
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
          for (const [position, id] of shuffle2DArray(matrix)
            .flat()
            .entries()) {
            const key = `${position}:${id}`;
            counts.set(key, (counts.get(key) ?? 0) + 1);
          }
        }
        expect([...counts.values()]).toEqual(
          new Array(size * size).fill(36 / size),
        );
      }),
    );
  });
});
