import {
  anything,
  array,
  assert,
  boolean,
  integer,
  property,
  record,
} from "fast-check";

import { parallel } from "@/Async/parallel";

const limitArbitrary = integer({ min: 1, max: 8 });

const taskArbitrary = record({
  duration: integer({ min: 1, max: 20 }),
  rejects: boolean(),
  result: anything(),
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

describe("parallel properties", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts tasks in input order, as soon as fewer than the limit are running", async () => {
    await assert(
      property(
        limitArbitrary,
        array(taskArbitrary, { maxLength: 15 }),
        async (limit, tasks) => {
          vi.useFakeTimers();
          const start = Date.now();
          const starts: { index: number; time: number }[] = [];
          let runningCount = 0;
          let peak = 0;
          const results = parallel(
            limit,
            tasks,
            ({ duration, result }, index) => {
              starts.push({ index, time: Date.now() - start });
              runningCount += 1;
              peak = Math.max(peak, runningCount);
              return new Promise((resolve) => {
                setTimeout(() => {
                  runningCount -= 1;
                  resolve(result);
                }, duration);
              });
            },
          );
          await vi.advanceTimersByTimeAsync(300);
          expect(await results).toEqual(tasks.map(({ result }) => result));
          expect(peak).toBe(Math.min(limit, tasks.length));
          expect(starts).toEqual(
            scheduleStarts(limit, tasks).map((time, index) => ({
              index,
              time,
            })),
          );
        },
      ),
    );
  });

  it("rejects with the failure that happens first", async () => {
    await assert(
      property(
        limitArbitrary,
        array(taskArbitrary, { minLength: 1, maxLength: 15 }),
        integer({ min: 0, max: 14 }),
        async (limit, tasks, failingIndex) => {
          vi.useFakeTimers();
          const start = Date.now();
          const ends = scheduleStarts(limit, tasks).map(
            (time, index) => time + tasks[index].duration,
          );
          const isFailing = (index: number): boolean =>
            tasks[index].rejects || index === failingIndex % tasks.length;
          const settled = Promise.allSettled([
            parallel(
              limit,
              tasks,
              ({ duration, result }, index) =>
                new Promise((resolve, reject) => {
                  if (isFailing(index)) {
                    setTimeout(reject, duration, index);
                  } else {
                    setTimeout(resolve, duration, result);
                  }
                }),
            ),
          ]).then(([result]) => ({ result, time: Date.now() - start }));
          await vi.advanceTimersByTimeAsync(300);

          const { result, time } = await settled;
          expect(result.status).toBe("rejected");
          expect(time).toBe(
            Math.min(...ends.filter((_, index) => isFailing(index))),
          );
          expect(
            [...ends.keys()].filter(
              (index) => isFailing(index) && ends[index] === time,
            ),
          ).toContain(result.status === "rejected" && result.reason);
        },
      ),
    );
  });
});
