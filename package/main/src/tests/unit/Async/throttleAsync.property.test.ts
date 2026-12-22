import { array, assert, constantFrom, nat, property, record } from "fast-check";

import { throttleAsync } from "@/Async/throttleAsync";

interface TimelineEvent {
  type: "resolving call" | "rejecting call" | "cancel";
  time: number;
  duration: number;
}

// Events happen at even times and tasks last an odd time, so that no event
// coincides with the end of a task, whose order would depend on the timer queue.
const timelineArbitrary = array(
  record({
    type: constantFrom(
      "resolving call",
      "resolving call",
      "rejecting call",
      "cancel",
    ),
    gap: nat(10).map((half) => half * 2),
    duration: nat(15).map((half) => half * 2 + 1),
  }),
  { maxLength: 12 },
).map((steps) => {
  let time = 2;
  return steps.map(({ type, gap, duration }) => {
    time += gap;
    return { type, time, duration };
  });
});

const simulate = (
  events: TimelineEvent[],
  wait: number,
): { invocations: number[]; outcomes: Map<number, string> } => {
  const invocations: number[] = [];
  const outcomes = new Map<number, string>();
  let running = { outcome: "", end: Number.NEGATIVE_INFINITY };
  for (const [call, { type, time, duration }] of events.entries()) {
    if (type === "cancel") {
      running = { outcome: "", end: Number.NEGATIVE_INFINITY };
    } else if (time < running.end) {
      outcomes.set(call, running.outcome);
    } else if (time < running.end + wait) {
      outcomes.set(call, "throttleAsync window not elapsed");
    } else {
      running = { outcome: `${type} ${call}`, end: time + duration };
      invocations.push(call);
      outcomes.set(call, running.outcome);
    }
  }
  return { invocations, outcomes };
};

describe("throttleAsync properties", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shares the running task and rejects calls in the window after it for any timeline", async () => {
    await assert(
      property(timelineArbitrary, nat(40), async (events, wait) => {
        vi.useFakeTimers();
        const invocations: number[] = [];
        const outcomes = new Map<number, string>();
        const throttled = throttleAsync(
          (call: number, { type, duration }: TimelineEvent) =>
            new Promise<string>((resolve, reject) => {
              invocations.push(call);
              setTimeout(() => {
                if (type === "rejecting call") {
                  reject(new Error(`${type} ${call}`));
                } else {
                  resolve(`${type} ${call}`);
                }
              }, duration);
            }),
          wait,
        );
        for (const [call, event] of events.entries()) {
          setTimeout(() => {
            if (event.type === "cancel") {
              throttled.cancel();
              return;
            }
            throttled(call, event)
              .catch((error: Error) => error.message)
              .then((outcome) => outcomes.set(call, outcome));
          }, event.time);
        }
        await vi.advanceTimersByTimeAsync(300);
        expect({
          invocations,
          outcomes,
        }).toEqual(simulate(events, wait));
      }),
    );
  });
});
