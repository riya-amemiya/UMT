import {
  array,
  assert,
  constantFrom,
  integer,
  nat,
  property,
  record,
} from "fast-check";

import { debounceAsync } from "@/Async/debounceAsync";

interface TimelineEvent {
  type: "resolving call" | "rejecting call" | "cancel";
  time: number;
}

interface Outcome {
  call: number;
  time: number;
  value: string;
}

// Events happen at even times and the wait is odd, so that no event coincides
// with the end of a wait, whose order would depend on the timer queue.
const timelineArbitrary = array(
  record({
    type: constantFrom(
      "resolving call",
      "resolving call",
      "rejecting call",
      "cancel",
    ),
    gap: nat(10).map((half) => half * 2),
  }),
  { maxLength: 12 },
).map((steps) => {
  let time = 2;
  return steps.map(({ type, gap }) => {
    time += gap;
    return { type, time };
  });
});

const simulate = (
  events: TimelineEvent[],
  wait: number,
): { invocations: { call: number; time: number }[]; outcomes: Outcome[] } => {
  const invocations: { call: number; time: number }[] = [];
  const outcomes: Outcome[] = [];
  let waiting: number[] = [];

  const settle = (time: number, value: string): void => {
    outcomes.push(...waiting.map((call) => ({ call, time, value })));
    waiting = [];
  };

  for (const [call, { type, time }] of events.entries()) {
    if (type === "cancel") {
      settle(time, "debounceAsync cancelled");
      continue;
    }
    waiting.push(call);
    if ((events[call + 1]?.time ?? Number.POSITIVE_INFINITY) > time + wait) {
      invocations.push({ call, time: time + wait });
      settle(time + wait, `${type} ${call}`);
    }
  }
  return { invocations, outcomes };
};

describe("debounceAsync properties", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("settles all calls of a burst with the outcome of its last call for any timeline", async () => {
    await assert(
      property(
        timelineArbitrary,
        integer({ min: 0, max: 15 }).map((half) => half * 2 + 1),
        async (events, wait) => {
          vi.useFakeTimers();
          const start = Date.now();
          const invocations: { call: number; time: number }[] = [];
          const outcomes: Outcome[] = [];
          const debounced = debounceAsync((call: number, type: string) => {
            invocations.push({ call, time: Date.now() - start });
            return type === "rejecting call"
              ? Promise.reject(new Error(`${type} ${call}`))
              : Promise.resolve(`${type} ${call}`);
          }, wait);
          for (const [call, { type, time }] of events.entries()) {
            setTimeout(() => {
              if (type === "cancel") {
                debounced.cancel();
                return;
              }
              debounced(call, type)
                .catch((error: Error) => error.message)
                .then((value) =>
                  outcomes.push({ call, time: Date.now() - start, value }),
                );
            }, time);
          }
          await vi.advanceTimersByTimeAsync(300);

          expect({
            invocations,
            outcomes: outcomes.toSorted((a, b) => a.call - b.call),
          }).toEqual(simulate(events, wait));
        },
      ),
    );
  });
});
