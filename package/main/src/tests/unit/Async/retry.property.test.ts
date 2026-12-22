import {
  assert,
  boolean,
  constantFrom,
  integer,
  nat,
  option,
  property,
  record,
} from "fast-check";

import { retry } from "@/Async/retry";

const backoffArbitrary = constantFrom("fixed", "exponential", "linear");

describe("retry properties", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("runs until the first success or until the retry budget is spent", async () => {
    await assert(
      property(
        nat(6),
        nat(6),
        nat(5),
        backoffArbitrary,
        async (failureCount, retries, delay, backoff) => {
          vi.useFakeTimers();
          const attempts: number[] = [];
          const retried: unknown[][] = [];
          const settled = Promise.allSettled([
            retry(
              () => {
                const attempt = attempts.length;
                attempts.push(attempt);
                return attempt < failureCount
                  ? Promise.reject(new Error(`failed ${attempt}`))
                  : Promise.resolve(`succeeded ${attempt}`);
              },
              {
                retries,
                delay,
                backoff,
                onRetry: (...parameters) => retried.push(parameters),
              },
            ),
          ]);
          await vi.runAllTimersAsync();

          expect(await settled).toEqual([
            failureCount <= retries
              ? { status: "fulfilled", value: `succeeded ${failureCount}` }
              : { status: "rejected", reason: new Error(`failed ${retries}`) },
          ]);
          expect(attempts).toHaveLength(Math.min(failureCount, retries) + 1);
          expect(retried).toEqual(
            attempts
              .slice(0, -1)
              .map((attempt) => [new Error(`failed ${attempt}`), attempt]),
          );
        },
      ),
    );
  });

  it("waits for the backoff times the jitter, capped by maxDelay, between attempts", async () => {
    await assert(
      property(
        nat(6),
        record({
          // A multiple of 8 keeps the eighths of the jitter in whole milliseconds.
          delay: integer({ min: 1, max: 20 }).map((value) => value * 8),
          backoff: backoffArbitrary,
          jitter: boolean(),
          maxDelay: option(integer({ min: 1, max: 1000 }), { nil: undefined }),
        }),
        integer({ min: 1, max: 7 }).map((eighths) => eighths / 8),
        async (retries, options, random) => {
          vi.useFakeTimers();
          vi.spyOn(Math, "random").mockReturnValue(random);
          const times: number[] = [];
          const settled = Promise.allSettled([
            retry(
              () => {
                times.push(Date.now());
                return Promise.reject(new Error("failed"));
              },
              { ...options, retries },
            ),
          ]);
          await vi.runAllTimersAsync();
          await settled;

          const { delay, backoff, jitter, maxDelay } = options;
          expect(
            times.slice(1).map((time, index) => time - times[index]),
          ).toEqual(
            Array.from({ length: retries }, (_, index) => {
              const factor = {
                fixed: 1,
                linear: index + 1,
                exponential: 2 ** index,
              }[backoff];
              return Math.min(
                delay * factor * (jitter ? random : 1),
                maxDelay ?? Number.POSITIVE_INFINITY,
              );
            }),
          );
        },
      ),
    );
  });

  it("stops at the first failure that shouldRetry turns down", async () => {
    await assert(
      property(nat(6), nat(6), async (retries, stopAt) => {
        vi.useFakeTimers();
        let attemptCount = 0;
        const asked: unknown[][] = [];
        const settled = Promise.allSettled([
          retry(
            () => {
              attemptCount += 1;
              return Promise.reject(new Error(`failed ${attemptCount - 1}`));
            },
            {
              retries,
              delay: 1,
              shouldRetry: (error, attempt) => {
                asked.push([error, attempt]);
                return attempt < stopAt;
              },
            },
          ),
        ]);
        await vi.runAllTimersAsync();

        const lastAttempt = Math.min(retries, stopAt);
        expect(await settled).toEqual([
          { status: "rejected", reason: new Error(`failed ${lastAttempt}`) },
        ]);
        expect(attemptCount).toBe(lastAttempt + 1);
        expect(asked).toEqual(
          Array.from({ length: Math.min(retries, stopAt + 1) }, (_, index) => [
            new Error(`failed ${index}`),
            index,
          ]),
        );
      }),
    );
  });

  it("starts no attempt after the signal is aborted and rejects with its reason", async () => {
    await assert(
      property(
        nat(5),
        integer({ min: 1, max: 5 }),
        async (attemptsBeforeAbort, extraRetries) => {
          vi.useFakeTimers();
          const reason = new Error("stopped");
          const controller = new AbortController();
          if (attemptsBeforeAbort === 0) {
            controller.abort(reason);
          }
          let attemptCount = 0;
          const settled = Promise.allSettled([
            retry(
              () => {
                attemptCount += 1;
                if (attemptCount === attemptsBeforeAbort) {
                  controller.abort(reason);
                }
                return Promise.reject(new Error("failed"));
              },
              {
                retries: attemptsBeforeAbort + extraRetries,
                delay: 1,
                signal: controller.signal,
              },
            ),
          ]);
          await vi.runAllTimersAsync();
          const [result] = await settled;
          expect(result.status === "rejected" && result.reason).toBe(reason);
          expect(attemptCount).toBe(attemptsBeforeAbort);
        },
      ),
    );
  });
});
