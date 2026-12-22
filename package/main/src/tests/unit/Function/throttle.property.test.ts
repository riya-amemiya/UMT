import {
  anything,
  array,
  assert,
  constantFrom,
  integer,
  object,
  oneof,
  property,
  record,
} from "fast-check";

import { throttle } from "@/Function/throttle";

type Operation =
  { type: "call" | "cancel" | "flush" } | { type: "advance"; ms: number };

interface Invocation {
  time: number;
  value: unknown;
}

const operationArbitrary = oneof(
  { arbitrary: record({ type: constantFrom("call") }), weight: 6 },
  {
    arbitrary: record({
      type: constantFrom("advance"),
      ms: integer({ min: 1, max: 40 }),
    }),
    weight: 6,
  },
  { arbitrary: record({ type: constantFrom("cancel", "flush") }), weight: 1 },
);

/** Every call passes its index, so the log shows which call was invoked and when. */
const simulate = (
  operations: Operation[],
  wait: number,
): { log: Invocation[]; pending: boolean[] } => {
  const log: Invocation[] = [];
  const pending: boolean[] = [];
  let now = 0;
  let windowEnd = 0;
  let queued: number[] = [];

  const invoke = (time: number, value: number): void => {
    log.push({ time, value });
    windowEnd = time + wait;
    queued = [];
  };

  for (const [value, operation] of operations.entries()) {
    if (operation.type === "call") {
      if (now >= windowEnd) {
        invoke(now, value);
      } else {
        queued = [value];
      }
    } else if (operation.type === "advance") {
      now += operation.ms;
      if (windowEnd <= now) {
        for (const last of queued) {
          invoke(windowEnd, last);
        }
      }
    } else if (operation.type === "flush") {
      for (const last of queued) {
        invoke(now, last);
      }
    } else {
      queued = [];
      windowEnd = now;
    }
    pending.push(queued.length > 0);
  }
  return { log, pending };
};

describe("throttle properties", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("invokes at the start and at the end of each window for any call timeline", async () => {
    await assert(
      property(
        array(operationArbitrary, { maxLength: 40 }),
        integer({ min: 0, max: 60 }),
        (operations, wait) => {
          vi.useFakeTimers();
          const start = Date.now();
          const log: Invocation[] = [];
          const pending: boolean[] = [];
          const throttled = throttle(
            (value) => log.push({ time: Date.now() - start, value }),
            wait,
          );
          for (const [index, operation] of operations.entries()) {
            if (operation.type === "call") {
              throttled(index);
            } else if (operation.type === "advance") {
              vi.advanceTimersByTime(operation.ms);
            } else if (operation.type === "flush") {
              throttled.flush();
            } else {
              throttled.cancel();
            }
            pending.push(throttled.pending());
          }
          expect({ log, pending }).toEqual(simulate(operations, wait));
        },
      ),
    );
  });

  it("leaves at least the wait between invocations and always delivers the last call", async () => {
    await assert(
      property(
        array(integer({ min: 1, max: 40 }), { minLength: 1, maxLength: 40 }),
        integer({ min: 1, max: 60 }),
        (gaps, wait) => {
          vi.useFakeTimers();
          const log: { time: number; value: unknown }[] = [];
          const throttled = throttle(
            (value) => log.push({ time: Date.now(), value }),
            wait,
          );
          for (const [index, gap] of gaps.entries()) {
            throttled(index);
            vi.advanceTimersByTime(gap);
          }
          vi.advanceTimersByTime(wait);
          for (const [index, { time }] of log.slice(1).entries()) {
            expect(time - log[index].time).toBeGreaterThanOrEqual(wait);
          }
          expect(log.at(-1)?.value).toBe(gaps.length - 1);
        },
      ),
    );
  });

  it("forwards the receiver and the arguments of the leading and the trailing call", async () => {
    await assert(
      property(
        array(record({ receiver: object(), parameters: array(anything()) }), {
          minLength: 2,
          maxLength: 2,
        }),
        (calls) => {
          vi.useFakeTimers();
          const received: { receiver: unknown; parameters: unknown[] }[] = [];
          const throttled = throttle(function (
            this: unknown,
            ...parameters: unknown[]
          ) {
            received.push({ receiver: this, parameters });
          }, 10);
          for (const { receiver, parameters } of calls) {
            throttled.apply(receiver, parameters);
          }
          vi.advanceTimersByTime(10);
          expect(received).toHaveLength(calls.length);
          for (const [index, { receiver, parameters }] of calls.entries()) {
            expect(received[index].receiver).toBe(receiver);
            expect(received[index].parameters).toEqual(parameters);
          }
        },
      ),
    );
  });

  // The context is cleared after the invocation, which also drops the one of a
  // call made by the function itself: flush() and its timer throw a TypeError.
  it.fails("invokes a call made from inside the throttled function", async () => {
    await assert(
      property(integer({ min: 1, max: 100 }), (wait) => {
        vi.useFakeTimers();
        const log: unknown[] = [];
        const throttled = throttle((value) => {
          log.push(value);
          if (value === "outer") {
            throttled("inner");
          }
        }, wait);
        throttled("outer");
        throttled.flush();
        expect(log).toEqual(["outer", "inner"]);
      }),
      { examples: [[10]] },
    );
  });
});
