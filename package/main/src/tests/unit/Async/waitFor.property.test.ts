import {
  anything,
  assert,
  boolean,
  constantFrom,
  integer,
  nat,
  property,
} from "fast-check";

import { waitFor } from "@/Async/waitFor";

const truthyArbitrary = anything().filter(Boolean);

const falsyArbitrary = constantFrom<unknown>(
  false,
  0,
  -0,
  Number.NaN,
  "",
  0n,
  null,
  undefined,
);

const intervalArbitrary = integer({ min: 1, max: 30 });

describe("waitFor properties", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("polls at every interval until the value is truthy or the timeout has elapsed", async () => {
    await assert(
      property(
        nat(120),
        intervalArbitrary,
        nat(12),
        truthyArbitrary,
        falsyArbitrary,
        boolean(),
        async (timeout, interval, falsyCount, truthy, falsy, isAsync) => {
          vi.useFakeTimers();
          const start = Date.now();
          const polls: number[] = [];
          const settled = Promise.allSettled([
            waitFor(
              () => {
                polls.push(Date.now() - start);
                const value = polls.length > falsyCount ? truthy : falsy;
                return isAsync ? Promise.resolve(value) : value;
              },
              { timeout, interval },
            ),
          ]);
          await vi.advanceTimersByTimeAsync(timeout + interval);

          const lastPoll = Math.ceil(timeout / interval);
          expect(await settled).toEqual([
            falsyCount <= lastPoll
              ? { status: "fulfilled", value: truthy }
              : {
                  status: "rejected",
                  reason: new Error(`waitFor timed out after ${timeout}ms`),
                },
          ]);
          expect(polls).toEqual(
            Array.from(
              { length: Math.min(falsyCount, lastPoll) + 1 },
              (_, index) => index * interval,
            ),
          );
        },
      ),
    );
  });

  it("stops polling and rejects when the condition throws or rejects", async () => {
    await assert(
      property(
        intervalArbitrary,
        nat(10),
        falsyArbitrary,
        boolean(),
        async (interval, falsyCount, falsy, isAsync) => {
          vi.useFakeTimers();
          const error = new Error("failed");
          let pollCount = 0;
          const settled = Promise.allSettled([
            waitFor(
              () => {
                pollCount += 1;
                if (pollCount <= falsyCount) {
                  return falsy;
                }
                if (isAsync) {
                  return Promise.reject(error);
                }
                throw error;
              },
              { interval },
            ),
          ]);
          await vi.advanceTimersByTimeAsync(300);
          const [result] = await settled;
          expect(result.status === "rejected" && result.reason).toBe(error);
          expect(pollCount).toBe(falsyCount + 1);
        },
      ),
    );
  });

  it("does not poll after the signal is aborted and rejects with its reason", async () => {
    await assert(
      property(
        intervalArbitrary,
        nat(9),
        falsyArbitrary,
        async (interval, pollsBeforeAbort, falsy) => {
          vi.useFakeTimers();
          const reason = new Error("stopped");
          const controller = new AbortController();
          if (pollsBeforeAbort === 0) {
            controller.abort(reason);
          }
          let pollCount = 0;
          const settled = Promise.allSettled([
            waitFor(
              () => {
                pollCount += 1;
                if (pollCount === pollsBeforeAbort) {
                  controller.abort(reason);
                }
                return falsy;
              },
              { interval, signal: controller.signal },
            ),
          ]);
          await vi.advanceTimersByTimeAsync(300);
          const [result] = await settled;
          expect(result.status === "rejected" && result.reason).toBe(reason);
          expect(pollCount).toBe(pollsBeforeAbort);
        },
      ),
    );
  });
});
