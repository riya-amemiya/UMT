import { anything, assert, boolean, integer, nat, property } from "fast-check";

import { timeout } from "@/Async/timeout";

describe("timeout properties", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("settles like the promise before the limit and with a timeout error after it", async () => {
    await assert(
      property(
        // Even durations and odd limits, as the order of a tie is unspecified.
        integer({ min: 1, max: 100 }).map((half) => half * 2),
        nat(100).map((half) => half * 2 + 1),
        boolean(),
        anything(),
        async (duration, limit, rejects, value) => {
          vi.useFakeTimers();
          const start = Date.now();
          const settled = Promise.allSettled([
            timeout(
              new Promise((resolve, reject) => {
                setTimeout(rejects ? reject : resolve, duration, value);
              }),
              limit,
            ),
          ]).then(([result]) => ({ result, time: Date.now() - start }));
          await vi.advanceTimersByTimeAsync(Math.max(duration, limit));

          const { result, time } = await settled;
          expect(time).toBe(Math.min(duration, limit));
          if (duration > limit) {
            expect(result).toEqual({
              status: "rejected",
              reason: new Error(`Timed out after ${limit}ms`),
            });
          } else {
            expect(result).toEqual(
              rejects
                ? { status: "rejected", reason: value }
                : { status: "fulfilled", value },
            );
          }
        },
      ),
    );
  });

  it("leaves no timer running once the promise has settled", async () => {
    await assert(
      property(
        boolean(),
        anything(),
        integer({ min: 1, max: 100_000 }),
        async (rejects, value, limit) => {
          vi.useFakeTimers();
          const timerCount = vi.getTimerCount();
          const wrapped = timeout(
            rejects ? Promise.reject(value) : Promise.resolve(value),
            limit,
          );
          expect(vi.getTimerCount()).toBe(timerCount + 1);
          await Promise.allSettled([wrapped]);
          expect(vi.getTimerCount()).toBe(timerCount);
        },
      ),
    );
  });
});
