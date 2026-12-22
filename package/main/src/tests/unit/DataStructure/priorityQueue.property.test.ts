import {
  array,
  assert,
  compareFunc,
  constantFrom,
  double,
  integer,
  oneof,
  option,
  property,
  record,
} from "fast-check";

import { PriorityQueue } from "@/DataStructure/priorityQueue";

interface Item {
  value: number;
  priority: number;
}

const operationsArbitrary = (priority: ReturnType<typeof double>) =>
  array(
    oneof(
      {
        arbitrary: record({ type: constantFrom("enqueue"), priority }),
        weight: 10,
      },
      { arbitrary: record({ type: constantFrom("dequeue") }), weight: 5 },
      { arbitrary: record({ type: constantFrom("clear") }), weight: 1 },
    ),
    { maxLength: 60 },
  );

const drain = <T>(queue: PriorityQueue<T>): (T | undefined)[] =>
  Array.from({ length: queue.size }, () => queue.dequeue());

const byValue = (a: Item, b: Item): number => a.value - b.value;

describe("PriorityQueue properties", () => {
  it("always exposes and removes an element of highest priority", async () => {
    await assert(
      property(
        array(double({ noNaN: true })),
        operationsArbitrary(double({ noNaN: true })),
        (initialPriorities, operations) => {
          const initialElements = initialPriorities.map((priority, index) => ({
            value: -index - 1,
            priority,
          }));
          const queue = new PriorityQueue(initialElements);
          let model: Item[] = [...initialElements];
          for (const [value, operation] of operations.entries()) {
            if (operation.type === "enqueue") {
              queue.enqueue(value, operation.priority);
              model.push({ value, priority: operation.priority });
            } else if (operation.type === "clear") {
              queue.clear();
              model = [];
            } else {
              const next = queue.peek();
              expect(queue.dequeue()).toBe(next);
              model = model.filter((element) => element.value !== next);
            }

            const top = model.find((element) => element.value === queue.peek());
            expect(queue.peekPriority()).toBe(top?.priority);
            expect(
              model.every(
                (element) => element.priority <= Number(top?.priority),
              ),
            ).toBe(true);
            expect(queue.size).toBe(model.length);
            expect(queue.isEmpty).toBe(model.length === 0);
            expect(queue.toArrayWithPriorities().toSorted(byValue)).toEqual(
              model.toSorted(byValue),
            );
            expect(queue.toArray()).toEqual(
              queue.toArrayWithPriorities().map((element) => element.value),
            );
          }
        },
      ),
    );
  });

  it("dequeues elements in the order of any total comparator", async () => {
    await assert(
      property(
        array(integer()),
        array(integer()),
        compareFunc<number>(),
        (initialPriorities, laterPriorities, compare) => {
          const elements = [...initialPriorities, ...laterPriorities].map(
            (priority, value) => ({ value, priority }),
          );
          const comparator = (a: Item, b: Item): number =>
            compare(a.priority, b.priority) || a.value - b.value;
          const initialElements = elements.slice(0, initialPriorities.length);
          const queue = new PriorityQueue(initialElements, comparator);
          for (const { value, priority } of elements.slice(
            initialPriorities.length,
          )) {
            queue.enqueue(value, priority);
          }
          expect(drain(queue)).toEqual(
            elements.toSorted(comparator).map((element) => element.value),
          );
          expect(initialElements).toEqual(
            elements.slice(0, initialPriorities.length),
          );
        },
      ),
    );
  });

  it("dequeues back elements last and in insertion order", async () => {
    await assert(
      property(
        array(double({ noNaN: true })),
        integer({ min: 1, max: 20 }),
        (priorities, backCount) => {
          const queue = new PriorityQueue<string>();
          for (const [index, priority] of priorities.entries()) {
            queue.enqueue(`front ${index}`, priority);
          }
          const backs = Array.from(
            { length: backCount },
            (_, index) => `back ${index}`,
          );
          for (const back of backs) {
            queue.enqueueBack(back);
          }
          expect(drain(queue).slice(priorities.length)).toEqual(backs);
        },
      ),
      {
        examples: [
          [[Number.NEGATIVE_INFINITY], 2],
          [[Number.POSITIVE_INFINITY], 2],
          [[Number.MIN_SAFE_INTEGER - 1], 2],
          [[-Number.MAX_VALUE, Number.NEGATIVE_INFINITY], 5],
        ],
      },
    );
  });

  it("keeps back elements in insertion order between any other operations", async () => {
    const saturated = oneof(
      constantFrom(
        Number.NEGATIVE_INFINITY,
        Number.POSITIVE_INFINITY,
        Number.MIN_SAFE_INTEGER,
        2 ** 53,
      ),
      double({ noNaN: true }),
    );
    await assert(
      property(
        array(
          oneof(
            record({ type: constantFrom("enqueue"), priority: saturated }),
            record({ type: constantFrom("enqueueBack", "dequeue") }),
          ),
          { maxLength: 60 },
        ),
        (operations) => {
          const queue = new PriorityQueue<{ back: number }>();
          const dequeued: ({ back: number } | undefined)[] = [];
          for (const [back, operation] of operations.entries()) {
            if (operation.type === "enqueue") {
              queue.enqueue({ back: -1 }, operation.priority);
            } else if (operation.type === "enqueueBack") {
              queue.enqueueBack({ back });
            } else {
              dequeued.push(queue.dequeue());
            }
          }
          const last = { back: operations.length };
          queue.enqueueBack(last);
          const remaining = drain(queue);
          expect(remaining.at(-1)).toBe(last);
          const backs = [...dequeued, ...remaining]
            .map((element) => element?.back ?? -1)
            .filter((back) => back >= 0);
          expect(backs).toEqual(backs.toSorted((a, b) => a - b));
        },
      ),
      {
        examples: [
          [
            [
              { type: "enqueue", priority: Number.NEGATIVE_INFINITY },
              { type: "enqueueBack" },
              { type: "enqueueBack" },
              { type: "enqueue", priority: Number.NEGATIVE_INFINITY },
              { type: "dequeue" },
              { type: "enqueueBack" },
            ],
          ],
        ],
      },
    );
  });

  it("gives back elements a priority one below the lowest in the queue", async () => {
    const small = integer({ min: -20, max: 20 });
    const comparator = compareFunc<number>().map(
      (compare) =>
        (a: Item, b: Item): number =>
          compare(a.priority, b.priority) || a.value - b.value,
    );
    await assert(
      property(
        array(small),
        option(comparator, { nil: undefined }),
        array(
          oneof(
            record({ type: constantFrom("enqueue"), priority: small }),
            record({ type: constantFrom("enqueueBack", "dequeue", "dequeue") }),
          ),
          { maxLength: 60 },
        ),
        (initialPriorities, compare, operations) => {
          const initialElements = initialPriorities.map((priority, index) => ({
            value: -index - 1,
            priority,
          }));
          const queue = new PriorityQueue(initialElements, compare);
          let model: Item[] = [...initialElements];
          for (const [value, operation] of operations.entries()) {
            if (operation.type === "enqueue") {
              queue.enqueue(value, operation.priority);
              model.push({ value, priority: operation.priority });
            } else if (operation.type === "enqueueBack") {
              queue.enqueueBack(value);
              const lowest =
                model.length === 0
                  ? 0
                  : Math.min(...model.map(({ priority }) => priority));
              model.push({ value, priority: lowest - 1 });
            } else {
              const removed = queue.dequeue();
              model = model.filter((element) => element.value !== removed);
            }
            expect(queue.toArrayWithPriorities().toSorted(byValue)).toEqual(
              model.toSorted(byValue),
            );
          }
        },
      ),
    );
  });

  it("starts over after clear", async () => {
    await assert(
      property(double({ noNaN: true }), (priority) => {
        const queue = new PriorityQueue<string>();
        queue.enqueue("front", priority);
        queue.enqueueBack("back");
        queue.enqueueBack("back");
        queue.clear();
        queue.enqueueBack("first");
        queue.enqueueBack("second");
        expect(queue.toArrayWithPriorities()).toEqual([
          { value: "first", priority: -1 },
          { value: "second", priority: -2 },
        ]);
      }),
      { examples: [[Number.NEGATIVE_INFINITY]] },
    );
  });
});
