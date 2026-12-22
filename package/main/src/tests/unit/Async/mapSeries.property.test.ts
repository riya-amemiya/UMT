import {
  anything,
  array,
  assert,
  integer,
  nat,
  property,
  record,
} from "fast-check";

import { mapSeries } from "@/Async/mapSeries";

const itemsArbitrary = array(
  record({ duration: integer({ min: 1, max: 20 }), result: anything() }),
  { maxLength: 15 },
);

describe("mapSeries properties", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts each task when the previous one ends and keeps the results in order", async () => {
    await assert(
      property(itemsArbitrary, async (items) => {
        vi.useFakeTimers();
        const start = Date.now();
        const starts: { index: number; time: number }[] = [];
        const mapped = mapSeries(
          items,
          ({ duration, result }, index) =>
            new Promise((resolve) => {
              starts.push({ index, time: Date.now() - start });
              setTimeout(resolve, duration, result);
            }),
        );
        await vi.advanceTimersByTimeAsync(300);
        expect(await mapped).toEqual(items.map(({ result }) => result));

        let elapsed = 0;
        const expectedStarts: { index: number; time: number }[] = [];
        for (const [index, { duration }] of items.entries()) {
          expectedStarts.push({ index, time: elapsed });
          elapsed += duration;
        }
        expect(starts).toEqual(expectedStarts);
      }),
    );
  });

  it("rejects with the first failure and never starts the following tasks", async () => {
    await assert(
      property(array(anything()), nat(9), async (items, failingIndex) => {
        const started: number[] = [];
        const [result] = await Promise.allSettled([
          mapSeries(items, (item, index) => {
            started.push(index);
            return index >= failingIndex
              ? Promise.reject(new Error(`failed ${index}`))
              : Promise.resolve(item);
          }),
        ]);
        expect(result).toEqual(
          failingIndex < items.length
            ? {
                status: "rejected",
                reason: new Error(`failed ${failingIndex}`),
              }
            : { status: "fulfilled", value: items },
        );
        expect(started).toEqual([...items.keys()].slice(0, failingIndex + 1));
      }),
    );
  });
});
