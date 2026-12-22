import {
  anything,
  array,
  assert,
  boolean,
  constantFrom,
  integer,
  object,
  oneof,
  property,
  record,
} from "fast-check";

import { debounce } from "@/Function/debounce";

type Operation =
  | { type: "call" | "cancel" | "flush" }
  | { type: "advance"; ms: number };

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
  options: { leading: boolean; trailing: boolean },
): { log: Invocation[]; pending: boolean[] } => {
  const log: Invocation[] = [];
  const pending: boolean[] = [];
  let now = 0;
  let deadline = Number.POSITIVE_INFINITY;
  let queued: Invocation[] = [];

  const endBurst = (time: number): void => {
    if (options.trailing) {
      log.push(...queued.map(({ value }) => ({ time, value })));
    }
    queued = [];
    deadline = Number.POSITIVE_INFINITY;
  };

  for (const [value, operation] of operations.entries()) {
    if (operation.type === "call") {
      const call = { time: now, value };
      if (options.leading && deadline === Number.POSITIVE_INFINITY) {
        log.push(call);
      } else {
        queued = [call];
      }
      deadline = now + wait;
    } else if (operation.type === "advance") {
      now += operation.ms;
      if (deadline <= now) {
        endBurst(deadline);
      }
    } else if (operation.type === "flush") {
      endBurst(now);
    } else {
      queued = [];
      deadline = Number.POSITIVE_INFINITY;
    }
    pending.push(deadline !== Number.POSITIVE_INFINITY);
  }
  return { log, pending };
};

describe("debounce properties", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("invokes on the configured edges of each burst for any call timeline", async () => {
    await assert(
      property(
        array(operationArbitrary, { maxLength: 40 }),
        integer({ min: 1, max: 60 }),
        record({ leading: boolean(), trailing: boolean() }),
        (operations, wait, options) => {
          vi.useFakeTimers();
          const start = Date.now();
          const log: Invocation[] = [];
          const pending: boolean[] = [];
          const debounced = debounce(
            (value) => log.push({ time: Date.now() - start, value }),
            wait,
            options,
          );
          for (const [index, operation] of operations.entries()) {
            if (operation.type === "call") {
              debounced(index);
            } else if (operation.type === "advance") {
              vi.advanceTimersByTime(operation.ms);
            } else if (operation.type === "flush") {
              debounced.flush();
            } else {
              debounced.cancel();
            }
            pending.push(debounced.pending());
          }
          expect({ log, pending }).toEqual(simulate(operations, wait, options));
        },
      ),
    );
  });

  it("invokes only the trailing edge when no options are given", async () => {
    await assert(
      property(
        integer({ min: 0, max: 100 }),
        integer({ min: 1, max: 10 }),
        (wait, callCount) => {
          vi.useFakeTimers();
          const log: unknown[] = [];
          const debounced = debounce((value) => log.push(value), wait);
          for (let call = 1; call <= callCount; call++) {
            debounced(call);
          }
          expect(log).toEqual([]);
          vi.advanceTimersByTime(wait + 1);
          expect(log).toEqual([callCount]);
          expect(debounced.pending()).toBe(false);
        },
      ),
    );
  });

  it("forwards the receiver and the arguments on both edges", async () => {
    await assert(
      property(
        object(),
        array(anything()),
        boolean(),
        (receiver, arguments_, leading) => {
          vi.useFakeTimers();
          const received: { receiver: unknown; arguments_: unknown[] }[] = [];
          const debounced = debounce(
            function (this: unknown, ...parameters: unknown[]) {
              received.push({ receiver: this, arguments_: parameters });
            },
            10,
            { leading, trailing: !leading },
          );
          debounced.apply(receiver, arguments_);
          vi.advanceTimersByTime(10);
          expect(received).toHaveLength(1);
          expect(received[0].receiver).toBe(receiver);
          expect(received[0].arguments_).toEqual(arguments_);
        },
      ),
    );
  });

  it("invokes a call made from inside the trailing invocation one wait later", async () => {
    await assert(
      property(
        integer({ min: 1, max: 100 }),
        integer({ min: 1, max: 5 }),
        (wait, depth) => {
          vi.useFakeTimers();
          const start = Date.now();
          const log: Invocation[] = [];
          const debounced = debounce((value) => {
            log.push({ time: Date.now() - start, value });
            if (log.length <= depth) {
              debounced(log.length);
            }
          }, wait);
          debounced(0);
          vi.advanceTimersByTime(wait * (depth + 1));
          expect(log).toEqual(
            Array.from({ length: depth + 1 }, (_, value) => ({
              time: wait * (value + 1),
              value,
            })),
          );
          expect(debounced.pending()).toBe(false);
        },
      ),
      { examples: [[10, 1]] },
    );
  });

  it("treats a call made from inside the leading invocation as part of the burst", async () => {
    await assert(
      property(integer({ min: 1, max: 100 }), boolean(), (wait, trailing) => {
        vi.useFakeTimers();
        const start = Date.now();
        const log: Invocation[] = [];
        const debounced = debounce(
          (value) => {
            log.push({ time: Date.now() - start, value });
            if (value === "outer") {
              debounced("inner");
            }
          },
          wait,
          { leading: true, trailing },
        );
        debounced("outer");
        expect(debounced.pending()).toBe(true);
        vi.advanceTimersByTime(wait * 3);
        expect(log).toEqual([
          { time: 0, value: "outer" },
          ...(trailing ? [{ time: wait, value: "inner" }] : []),
        ]);
        expect(debounced.pending()).toBe(false);
      }),
      {
        examples: [
          [10, true],
          [10, false],
        ],
      },
    );
  });
});
