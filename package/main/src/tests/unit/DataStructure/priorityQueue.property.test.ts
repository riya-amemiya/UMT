import {
  array,
  assert,
  compareFunc,
  constantFrom,
  double,
  integer,
  oneof,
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

  // Restricted to magnitudes at which subtracting 1 still changes the priority.
  it("dequeues back elements last and in insertion order", async () => {
    await assert(
      property(
        array(double({ min: -(2 ** 51), max: 2 ** 51, noNaN: true })),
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
    );
  });

  // enqueueBack uses minimum - 1, which equals the minimum itself from 2 ** 53
  // on, so back elements tie: the queue returns "second" before "first".
  it.fails("dequeues back elements in insertion order after any priority", async () => {
    await assert(
      property(double({ noNaN: true }), (priority) => {
        const queue = new PriorityQueue<string>();
        queue.enqueue("front", priority);
        queue.enqueueBack("first");
        queue.enqueueBack("second");
        expect(drain(queue)).toEqual(["front", "first", "second"]);
      }),
      {
        examples: [[Number.NEGATIVE_INFINITY], [Number.MIN_SAFE_INTEGER - 1]],
      },
    );
  });
});
