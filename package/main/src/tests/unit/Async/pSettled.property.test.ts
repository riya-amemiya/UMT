import {
  anything,
  array,
  assert,
  boolean,
  constantFrom,
  integer,
  option,
  property,
  record,
} from "fast-check";

import { pSettled } from "@/Async/pSettled";

const limitArbitrary = option(integer({ min: -1, max: 8 }), { nil: undefined });

const outcomeArbitrary = record({
  duration: integer({ min: 1, max: 20 }),
  rejects: boolean(),
  value: anything(),
});

/** Gives each task, in input order, to the worker that becomes free first. */
const scheduleStarts = (
  limit: number,
  tasks: { duration: number }[],
): number[] => {
  const freeAt = new Array<number>(limit).fill(0);
  return tasks.map(({ duration }) => {
    const start = Math.min(...freeAt);
    freeAt[freeAt.indexOf(start)] = start + duration;
    return start;
  });
};

describe("pSettled properties", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("reports the same results as Promise.allSettled for promises and thunks", async () => {
    await assert(
      property(
        array(
          record({
            kind: constantFrom("promise", "thunk", "throwing thunk"),
            rejects: boolean(),
            value: anything(),
          }),
        ),
        limitArbitrary,
        async (outcomes, limit) => {
          const promises = outcomes.map(({ kind, rejects, value }) => {
            if (kind === "throwing thunk") {
              return Promise.reject(new Error("thrown"));
            }
            return rejects ? Promise.reject(value) : Promise.resolve(value);
          });
          // Awaited first so that no rejection waits for a free slot unhandled.
          const expected = await Promise.allSettled(promises);
          const tasks = new Set(
            outcomes.map(({ kind }, index) => {
              if (kind === "promise") {
                return promises[index];
              }
              return (): Promise<unknown> => {
                if (kind === "throwing thunk") {
                  throw new Error("thrown");
                }
                return promises[index];
              };
            }),
          );
          expect(await pSettled(tasks, limit)).toEqual(expected);
        },
      ),
    );
  });

  it("starts thunks in input order, as soon as fewer than the limit are running", async () => {
    await assert(
      property(
        array(outcomeArbitrary, { minLength: 1, maxLength: 15 }),
        limitArbitrary,
        async (outcomes, limit) => {
          vi.useFakeTimers();
          const start = Date.now();
          const starts: { index: number; time: number }[] = [];
          let runningCount = 0;
          let peak = 0;
          const settled = pSettled(
            outcomes.map(({ duration, rejects, value }, index) => () => {
              starts.push({ index, time: Date.now() - start });
              runningCount += 1;
              peak = Math.max(peak, runningCount);
              return new Promise((resolve, reject) => {
                setTimeout(() => {
                  runningCount -= 1;
                  (rejects ? reject : resolve)(value);
                }, duration);
              });
            }),
            limit,
          );
          await vi.advanceTimersByTimeAsync(300);
          expect(await settled).toEqual(
            outcomes.map(({ rejects, value }) =>
              rejects
                ? { status: "rejected", reason: value }
                : { status: "fulfilled", value },
            ),
          );

          const workerCount =
            limit !== undefined && limit > 0 ? limit : outcomes.length;
          expect(peak).toBe(Math.min(workerCount, outcomes.length));
          expect(starts).toEqual(
            scheduleStarts(workerCount, outcomes).map((time, index) => ({
              index,
              time,
            })),
          );
        },
      ),
    );
  });
});
