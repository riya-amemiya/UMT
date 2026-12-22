import {
  array,
  assert,
  constantFrom,
  integer,
  oneof,
  option,
  property,
  record,
} from "fast-check";

import { Deque } from "@/DataStructure/deque";

type Operation =
  | { type: "pushFront" | "pushBack"; value: number | undefined }
  | { type: "popFront" | "popBack" | "clear" };

const operationArbitrary = oneof(
  {
    arbitrary: record({
      type: constantFrom("pushFront", "pushBack"),
      value: option(integer(), { nil: undefined }),
    }),
    weight: 10,
  },
  {
    arbitrary: record({ type: constantFrom("popFront", "popBack") }),
    weight: 4,
  },
  { arbitrary: record({ type: constantFrom("clear") }), weight: 1 },
);

const applyToBoth = (
  deque: Deque<number | undefined>,
  model: (number | undefined)[],
  operation: Operation,
): { actual: unknown; expected: unknown } => {
  if (operation.type === "pushFront") {
    model.unshift(operation.value);
    return { actual: deque.pushFront(operation.value), expected: undefined };
  }
  if (operation.type === "pushBack") {
    model.push(operation.value);
    return { actual: deque.pushBack(operation.value), expected: undefined };
  }
  if (operation.type === "popFront") {
    return { actual: deque.popFront(), expected: model.shift() };
  }
  if (operation.type === "popBack") {
    return { actual: deque.popBack(), expected: model.pop() };
  }
  model.length = 0;
  return { actual: deque.clear(), expected: undefined };
};

describe("Deque properties", () => {
  it("behaves like an array under any sequence of operations", async () => {
    await assert(
      property(array(operationArbitrary, { maxLength: 100 }), (operations) => {
        const deque = new Deque<number | undefined>();
        const model: (number | undefined)[] = [];
        for (const operation of operations) {
          const { actual, expected } = applyToBoth(deque, model, operation);
          expect(actual).toBe(expected);
          expect(deque.size).toBe(model.length);
          expect(deque.isEmpty).toBe(model.length === 0);
          expect(deque.peekFront()).toBe(model[0]);
          expect(deque.peekBack()).toBe(model.at(-1));
          expect([...deque]).toStrictEqual(model);
        }
      }),
    );
  });

  it("keeps the order when the buffer grows while its content wraps around", async () => {
    await assert(
      property(
        array(integer(), { minLength: 1, maxLength: 70 }),
        array(integer(), { minLength: 16, maxLength: 70 }),
        (fronts, backs) => {
          const deque = new Deque<number>();
          for (const value of fronts) {
            deque.pushFront(value);
          }
          for (const value of backs) {
            deque.pushBack(value);
          }
          expect([...deque]).toEqual([...fronts.toReversed(), ...backs]);
        },
      ),
    );
  });

  it("is a queue from one end and a stack from the other", async () => {
    await assert(
      property(array(integer(), { maxLength: 70 }), (values) => {
        const queue = new Deque<number>();
        const stack = new Deque<number>();
        for (const value of values) {
          queue.pushBack(value);
          stack.pushBack(value);
        }
        expect(values.map(() => queue.popFront())).toEqual(values);
        expect(values.map(() => stack.popBack())).toEqual(values.toReversed());
        expect(queue.isEmpty).toBe(true);
        expect(stack.isEmpty).toBe(true);
      }),
    );
  });
});
