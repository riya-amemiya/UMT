import { array, assert, integer, property } from "fast-check";

import { sleep } from "@/Async/sleep";

describe("sleep properties", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("wakes every sleeper exactly when its own delay has elapsed", async () => {
    await assert(
      property(
        array(integer({ min: 1, max: 300 }), { minLength: 1 }),
        async (delays) => {
          vi.useFakeTimers();
          const start = Date.now();
          const wakeUps = Promise.all(
            delays.map((delay) => sleep(delay).then(() => Date.now() - start)),
          );
          await vi.advanceTimersByTimeAsync(300);
          await expect(wakeUps).resolves.toEqual(delays);
        },
      ),
    );
  });

  it("wakes sleepers in the order of their delays, first come first served", async () => {
    await assert(
      property(
        array(integer({ min: 1, max: 20 }), { minLength: 1 }),
        async (delays) => {
          vi.useFakeTimers();
          const order: number[] = [];
          for (const [index, delay] of delays.entries()) {
            sleep(delay).then(() => order.push(index));
          }
          await vi.advanceTimersByTimeAsync(20);
          expect(order).toEqual(
            [...delays.keys()].toSorted((a, b) => delays[a] - delays[b]),
          );
        },
      ),
    );
  });
});
