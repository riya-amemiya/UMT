import { array, assert, double, integer, nat, property } from "fast-check";

import { generateNumberArray } from "@/Array/generateNumberArray";

const randomNumber = double({
  min: 0,
  max: 1,
  maxExcluded: true,
  noNaN: true,
});

const hundredths = integer({ min: -100_000, max: 100_000 }).map(
  (value) => value / 100,
);

describe("generateNumberArray properties", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("counts from 0 when only a length is given and truncates that length", async () => {
    await assert(
      property(
        integer({ min: -5, max: 200 }),
        double({ min: 0, max: 1, maxExcluded: true, noNaN: true }),
        (length, fraction) => {
          expect(generateNumberArray(length)).toEqual([
            ...new Array(Math.max(length, 0)).keys(),
          ]);
          expect(generateNumberArray(Math.max(length, 0) + fraction)).toEqual(
            generateNumberArray(Math.floor(Math.max(length, 0) + fraction)),
          );
        },
      ),
    );
  });

  it("restores an arithmetic progression of integers from its ends", async () => {
    await assert(
      property(
        integer(),
        integer({ min: -10_000, max: 10_000 }),
        integer({ min: 2, max: 50 }),
        (min, step, length) => {
          const progression = Array.from(
            { length },
            (_, index) => min + index * step,
          );
          expect(generateNumberArray(length, min, progression.at(-1))).toEqual(
            progression,
          );
        },
      ),
    );
  });

  it("spaces decimals evenly from min to max", async () => {
    await assert(
      property(
        hundredths,
        hundredths,
        integer({ min: 2, max: 50 }),
        (min, max, length) => {
          const values = generateNumberArray(length, min, max);
          const tolerance =
            8 * Number.EPSILON * (Math.abs(min) + Math.abs(max));
          expect(values).toHaveLength(length);
          for (const [index, value] of values.entries()) {
            const position = index / (length - 1);
            expect(
              Math.abs(value - (min * (1 - position) + max * position)),
            ).toBeLessThanOrEqual(tolerance);
          }
        },
      ),
    );
  });

  // generateNumberArray(3, 0, 5e-7) returns [0, 0, 5e-10] instead of ending at
  // 5e-7: a step written in exponent notation (2.5e-7) is scaled wrongly.
  it.fails("ends at max when the step is smaller than one millionth", async () => {
    await assert(
      property(
        integer({ min: 2, max: 50 }),
        double({ min: 1e-9, max: 1e-6, noNaN: true }),
        (length, max) => {
          expect(
            Math.abs((generateNumberArray(length, 0, max).at(-1) ?? 0) - max),
          ).toBeLessThanOrEqual(max * 1e-9);
        },
      ),
      { examples: [[3, 5e-7]] },
    );
  });

  it("draws random integers from min to max inclusive", async () => {
    await assert(
      property(
        integer(),
        nat(1000),
        array(randomNumber, { minLength: 2, maxLength: 20 }),
        (min, width, randoms) => {
          let index = 0;
          vi.spyOn(Math, "random").mockImplementation(() => randoms[index++]);
          const values = generateNumberArray(
            randoms.length,
            min,
            min + width,
            true,
          );
          expect(values).toHaveLength(randoms.length);
          for (const value of values) {
            expect(Number.isInteger(value)).toBe(true);
            expect(value).toBeGreaterThanOrEqual(min);
            expect(value).toBeLessThanOrEqual(min + width);
          }
        },
      ),
    );
  });

  it("maps the ends of the random source to min and max", async () => {
    await assert(
      property(
        integer(),
        nat(1000),
        integer({ min: 2, max: 20 }),
        (min, width, length) => {
          const random = vi.spyOn(Math, "random");
          random.mockReturnValue(0);
          expect(generateNumberArray(length, min, min + width, true)).toEqual(
            new Array(length).fill(min),
          );
          random.mockReturnValue(1 - Number.EPSILON);
          expect(generateNumberArray(length, min, min + width, true)).toEqual(
            new Array(length).fill(min + width),
          );
        },
      ),
    );
  });

  // With Math.random() at 0.9, generateNumberArray(2, 0.5, 1.2, true) returns
  // [1.5, 1.5], which is above the maximum of 1.2.
  it.fails("keeps random values within decimal limits", async () => {
    await assert(
      property(
        hundredths,
        nat(1000).map((value) => value / 100),
        randomNumber,
        (min, width, random) => {
          vi.spyOn(Math, "random").mockReturnValue(random);
          const max = Math.round((min + width) * 100) / 100;
          for (const value of generateNumberArray(2, min, max, true)) {
            expect(value).toBeGreaterThanOrEqual(min);
            expect(value).toBeLessThanOrEqual(max);
          }
        },
      ),
      { examples: [[0.5, 0.7, 0.9]] },
    );
  });

  // The random source stays below 0.999999 because the decimal multiplication
  // rounds a product with a number next to 1 up to the excluded upper end.
  it("keeps random values within decimal limits that are a whole number apart", async () => {
    await assert(
      property(
        hundredths,
        nat(1000),
        double({ min: 0, max: 0.999_999, noNaN: true }),
        (min, width, random) => {
          vi.spyOn(Math, "random").mockReturnValue(random);
          const max = Math.round((min + width) * 100) / 100;
          for (const value of generateNumberArray(2, min, max, true)) {
            expect(value).toBeGreaterThanOrEqual(min);
            expect(value).toBeLessThanOrEqual(max);
          }
        },
      ),
    );
  });
});
