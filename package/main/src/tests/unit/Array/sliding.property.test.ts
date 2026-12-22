import { anything, array, assert, integer, property } from "fast-check";

import { sliding } from "@/Array/sliding";

const size = integer({ min: 1, max: 6 });

describe("sliding properties", () => {
  it("returns a full window for every start position that fits", async () => {
    await assert(
      property(
        array(anything()),
        size,
        integer({ min: 1, max: 6 }),
        (values, width, step) => {
          const windows = sliding(values, width, step);
          expect(windows).toHaveLength(
            Math.max(Math.floor((values.length - width) / step) + 1, 0),
          );
          for (const [index, window] of windows.entries()) {
            expect(window).toHaveLength(width);
            for (const [offset, value] of window.entries()) {
              expect(value).toBe(values[index * step + offset]);
            }
          }
        },
      ),
    );
  });

  it("restores the array from the first window and the last element of the others", async () => {
    await assert(
      property(
        array(anything(), { minLength: 6, maxLength: 20 }),
        size,
        (values, width) => {
          const windows = sliding(values, width);
          expect([
            ...windows[0],
            ...windows.slice(1).map((window) => window.at(-1)),
          ]).toEqual(values);
        },
      ),
    );
  });

  it("splits the array without overlap when the step equals the size", async () => {
    await assert(
      property(array(anything()), size, (values, width) => {
        expect(sliding(values, width, width).flat()).toEqual(
          values.slice(0, values.length - (values.length % width)),
        );
      }),
    );
  });
});
