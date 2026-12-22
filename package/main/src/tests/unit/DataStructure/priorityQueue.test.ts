import { PriorityQueue } from "@/DataStructure/priorityQueue";

describe("PriorityQueue", () => {
  describe("constructor", () => {
    it("should create an empty queue", () => {
      const queue = new PriorityQueue<string>();
      expect(queue.size).toBe(0);
      expect(queue.isEmpty).toBe(true);
    });

    it("should create a queue with initial elements", () => {
      const initialElements = [
        { value: "low", priority: 1 },
        { value: "high", priority: 3 },
        { value: "medium", priority: 2 },
      ];
      const queue = new PriorityQueue<string>(initialElements);
      expect(queue.size).toBe(3);
      expect(queue.peek()).toBe("high");
    });

    it("should create a queue with empty initial elements", () => {
      const queue = new PriorityQueue<string>([]);
      expect(queue.size).toBe(0);
      expect(queue.isEmpty).toBe(true);
    });

    it("should track minimum priority when first element is not the smallest", () => {
      const queue = new PriorityQueue<string>([
        { value: "high", priority: 10 },
        { value: "low", priority: 1 },
        { value: "medium", priority: 5 },
      ]);
      queue.enqueueBack("back");
      expect(queue.dequeue()).toBe("high");
      expect(queue.dequeue()).toBe("medium");
      expect(queue.dequeue()).toBe("low");
      expect(queue.dequeue()).toBe("back");
    });
  });

  describe("comparisons", () => {
    const createComparator = () =>
      vi.fn(
        (a: { priority: number }, b: { priority: number }) =>
          b.priority - a.priority,
      );

    it("should not move initial elements of equal priority", () => {
      const comparator = createComparator();
      const elements = Array.from({ length: 63 }, (_, value) => ({
        value,
        priority: 1,
      }));
      const queue = new PriorityQueue<number>(elements, comparator);
      expect(queue.size).toBe(63);
      // One comparison for every element that has a parent
      expect(comparator).toHaveBeenCalledTimes(62);
    });

    it("should compare a new element of equal priority only once", () => {
      const comparator = createComparator();
      const queue = new PriorityQueue<number>(undefined, comparator);
      for (let index = 0; index < 64; index++) {
        queue.enqueue(index, 1);
      }
      expect(comparator).toHaveBeenCalledTimes(63);
    });
  });

  describe("enqueue", () => {
    it("should add elements to the queue", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("first", 1);
      queue.enqueue("second", 2);
      queue.enqueue("third", 3);

      expect(queue.size).toBe(3);
      expect(queue.isEmpty).toBe(false);
    });

    it("should maintain priority order", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("low", 1);
      queue.enqueue("high", 3);
      queue.enqueue("medium", 2);

      expect(queue.peek()).toBe("high");
    });
  });

  describe("enqueueBack", () => {
    it("should use a priority below negative initial priorities", () => {
      const queue = new PriorityQueue<string>([{ value: "a", priority: -5 }]);
      queue.enqueueBack("b");
      expect(queue.dequeue()).toBe("a");
      expect(queue.dequeue()).toBe("b");
    });

    it("should use a priority one below the only element", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("a", 5);
      queue.enqueueBack("b");
      expect(queue.toArrayWithPriorities()).toEqual([
        { value: "a", priority: 5 },
        { value: "b", priority: 4 },
      ]);
    });

    it("should use -1 in a queue that became empty", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("a", 5);
      queue.dequeue();
      queue.enqueueBack("b");
      queue.enqueueBack("c");
      expect(queue.toArrayWithPriorities()).toEqual([
        { value: "b", priority: -1 },
        { value: "c", priority: -2 },
      ]);
    });

    it("should keep the order when the priority cannot get lower", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("a", Number.NEGATIVE_INFINITY);
      queue.enqueueBack("b");
      queue.enqueueBack("c");
      queue.enqueueBack("d");
      expect(Array.from({ length: 4 }, () => queue.dequeue())).toEqual([
        "a",
        "b",
        "c",
        "d",
      ]);
    });

    it("should come out before a later element of lower priority", () => {
      const queue = new PriorityQueue<string>([
        { value: "first", priority: -1e300 },
      ]);
      queue.enqueueBack("back");
      expect(queue.dequeue()).toBe("first");

      queue.enqueue("lowest", Number.NEGATIVE_INFINITY);
      expect(queue.dequeue()).toBe("back");
      expect(queue.dequeue()).toBe("lowest");
    });

    it("should not look at every element", () => {
      let reads = 0;
      const createElements = () =>
        Array.from({ length: 1000 }, (_, value) => ({
          value,
          get priority() {
            reads += 1;
            return value;
          },
        }));

      const queue = new PriorityQueue<number>(createElements());
      reads = 0;
      queue.enqueueBack(-1);
      expect(reads).toBeLessThan(20);

      const ordered = new PriorityQueue<number>(
        createElements(),
        (a, b) => a.value - b.value,
      );
      ordered.enqueueBack(-1);
      reads = 0;
      for (let round = 0; round < 10; round++) {
        ordered.dequeue();
        ordered.enqueueBack(-1);
      }
      expect(reads).toBeLessThan(200);
    });

    describe("with a comparator", () => {
      const createMinHeap = () =>
        new PriorityQueue<string>(undefined, (a, b) => a.priority - b.priority);

      it("should ignore priorities that left the queue", () => {
        const queue = createMinHeap();
        queue.enqueue("a", 1);
        queue.enqueue("b", 5);
        queue.dequeue();
        queue.enqueueBack("c");
        expect(queue.toArrayWithPriorities()).toEqual([
          { value: "c", priority: 4 },
          { value: "b", priority: 5 },
        ]);
      });

      it("should follow every change between two calls", () => {
        const queue = createMinHeap();
        const enqueueBack = () => {
          queue.enqueueBack("back");
          return queue.peekPriority();
        };
        for (const priority of [40, 10, 30, 20, 20]) {
          queue.enqueue("a", priority);
        }
        expect(enqueueBack()).toBe(9);
        expect(enqueueBack()).toBe(8);
        queue.dequeue();
        queue.dequeue();
        expect(enqueueBack()).toBe(9);
        queue.enqueue("a", 5);
        queue.enqueue("a", 50);
        expect(enqueueBack()).toBe(4);
        for (let index = 0; index < 4; index++) {
          queue.dequeue();
        }
        // Only one of the two elements with priority 20 is gone now.
        queue.dequeue();
        expect(enqueueBack()).toBe(19);
      });

      it("should start over when the queue is empty", () => {
        const queue = createMinHeap();
        queue.enqueue("a", 5);
        queue.enqueueBack("b");
        queue.clear();
        queue.enqueueBack("c");
        expect(queue.peekPriority()).toBe(-1);
        queue.dequeue();
        queue.enqueueBack("d");
        expect(queue.peekPriority()).toBe(-1);
        queue.enqueue("e", -7);
        queue.enqueueBack("f");
        expect(queue.peekPriority()).toBe(-8);
      });

      it("should not keep every priority that left the queue", () => {
        const queue = new PriorityQueue<string>(
          undefined,
          (a, b) => b.priority - a.priority,
        );
        queue.enqueue("a", 1);
        queue.enqueueBack("b");
        for (let index = 0; index < 1000; index++) {
          queue.enqueue("c", 2);
          queue.dequeue();
        }
        expect(JSON.stringify(queue).length).toBeLessThan(1000);
        queue.enqueueBack("d");
        expect(queue.toArrayWithPriorities()).toContainEqual({
          value: "d",
          priority: -1,
        });
      });

      it("should accept elements without a usable priority", () => {
        const queue = new PriorityQueue<number>(
          undefined,
          (a, b) => a.value - b.value,
        );
        queue.enqueue(2, Number.NaN);
        queue.enqueue(1, Number.NaN);
        queue.enqueueBack(3);
        expect([queue.dequeue(), queue.dequeue(), queue.dequeue()]).toEqual([
          1, 2, 3,
        ]);
      });
    });

    it("should add elements to the back of the queue", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("high", 10);
      queue.enqueue("medium", 5);
      queue.enqueueBack("back1");
      queue.enqueueBack("back2");

      expect(queue.size).toBe(4);
      expect(queue.dequeue()).toBe("high");
      expect(queue.dequeue()).toBe("medium");
      expect(queue.dequeue()).toBe("back1");
      expect(queue.dequeue()).toBe("back2");
    });

    it("should work with empty queue", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueueBack("first");
      queue.enqueueBack("second");

      expect(queue.dequeue()).toBe("first");
      expect(queue.dequeue()).toBe("second");
    });

    it("should maintain FIFO order for back elements", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueueBack("first");
      queue.enqueueBack("second");
      queue.enqueueBack("third");

      expect(queue.dequeue()).toBe("first");
      expect(queue.dequeue()).toBe("second");
      expect(queue.dequeue()).toBe("third");
    });

    it("should place back elements after priority elements", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueueBack("back1");
      queue.enqueue("priority", 1);
      queue.enqueueBack("back2");

      expect(queue.dequeue()).toBe("priority");
      expect(queue.dequeue()).toBe("back1");
      expect(queue.dequeue()).toBe("back2");
    });
  });

  describe("dequeue", () => {
    it("should return undefined for empty queue", () => {
      const queue = new PriorityQueue<string>();
      expect(queue.dequeue()).toBeUndefined();
    });

    it("should remove and return highest priority element", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("low", 1);
      queue.enqueue("high", 3);
      queue.enqueue("medium", 2);

      expect(queue.dequeue()).toBe("high");
      expect(queue.dequeue()).toBe("medium");
      expect(queue.dequeue()).toBe("low");
      expect(queue.dequeue()).toBeUndefined();
    });

    it("should handle single element queue", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("single", 1);

      expect(queue.dequeue()).toBe("single");
      expect(queue.isEmpty).toBe(true);
    });

    it("should handle elements with same priority", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("first", 1);
      queue.enqueue("second", 1);
      queue.enqueue("third", 1);

      const results = [queue.dequeue(), queue.dequeue(), queue.dequeue()];
      expect(results).toContain("first");
      expect(results).toContain("second");
      expect(results).toContain("third");
    });
  });

  describe("peek", () => {
    it("should return undefined for empty queue", () => {
      const queue = new PriorityQueue<string>();
      expect(queue.peek()).toBeUndefined();
    });

    it("should return highest priority element without removing it", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("low", 1);
      queue.enqueue("high", 3);
      queue.enqueue("medium", 2);

      expect(queue.peek()).toBe("high");
      expect(queue.size).toBe(3);
      expect(queue.peek()).toBe("high");
    });
  });

  describe("peekPriority", () => {
    it("should return undefined for empty queue", () => {
      const queue = new PriorityQueue<string>();
      expect(queue.peekPriority()).toBeUndefined();
    });

    it("should return highest priority value", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("low", 1);
      queue.enqueue("high", 3);
      queue.enqueue("medium", 2);

      expect(queue.peekPriority()).toBe(3);
    });
  });

  describe("clear", () => {
    it("should remove all elements", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("first", 1);
      queue.enqueue("second", 2);
      queue.enqueue("third", 3);

      queue.clear();

      expect(queue.size).toBe(0);
      expect(queue.isEmpty).toBe(true);
      expect(queue.peek()).toBeUndefined();
    });
  });

  describe("toArray", () => {
    it("should return empty array for empty queue", () => {
      const queue = new PriorityQueue<string>();
      expect(queue.toArray()).toEqual([]);
    });

    it("should return all elements", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("first", 1);
      queue.enqueue("second", 2);
      queue.enqueue("third", 3);

      const array = queue.toArray();
      expect(array).toHaveLength(3);
      expect(array).toContain("first");
      expect(array).toContain("second");
      expect(array).toContain("third");
    });
  });

  describe("toArrayWithPriorities", () => {
    it("should return a copy", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("a", 1);
      queue.toArrayWithPriorities().pop();
      expect(queue.size).toBe(1);
    });

    it("should return empty array for empty queue", () => {
      const queue = new PriorityQueue<string>();
      expect(queue.toArrayWithPriorities()).toEqual([]);
    });

    it("should return all elements with priorities", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("first", 1);
      queue.enqueue("second", 2);
      queue.enqueue("third", 3);

      const array = queue.toArrayWithPriorities();
      expect(array).toHaveLength(3);
      expect(array).toContainEqual({ value: "first", priority: 1 });
      expect(array).toContainEqual({ value: "second", priority: 2 });
      expect(array).toContainEqual({ value: "third", priority: 3 });
    });
  });

  describe("edge cases", () => {
    it("should handle negative priorities", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("negative", -5);
      queue.enqueue("zero", 0);
      queue.enqueue("positive", 5);

      expect(queue.dequeue()).toBe("positive");
      expect(queue.dequeue()).toBe("zero");
      expect(queue.dequeue()).toBe("negative");
    });

    it("should handle decimal priorities", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("low", 1.1);
      queue.enqueue("high", 1.9);
      queue.enqueue("medium", 1.5);

      expect(queue.dequeue()).toBe("high");
      expect(queue.dequeue()).toBe("medium");
      expect(queue.dequeue()).toBe("low");
    });

    it("should handle zero priority", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("zero", 0);
      queue.enqueue("positive", 1);
      queue.enqueue("negative", -1);

      expect(queue.dequeue()).toBe("positive");
      expect(queue.dequeue()).toBe("zero");
      expect(queue.dequeue()).toBe("negative");
    });

    it("should handle very large priorities", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("max", Number.MAX_SAFE_INTEGER);
      queue.enqueue("min", Number.MIN_SAFE_INTEGER);
      queue.enqueue("normal", 1);

      expect(queue.dequeue()).toBe("max");
      expect(queue.dequeue()).toBe("normal");
      expect(queue.dequeue()).toBe("min");
    });

    it("should handle Infinity priorities", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("positive-infinity", Number.POSITIVE_INFINITY);
      queue.enqueue("negative-infinity", Number.NEGATIVE_INFINITY);
      queue.enqueue("normal", 1);

      expect(queue.dequeue()).toBe("positive-infinity");
      expect(queue.dequeue()).toBe("normal");
      expect(queue.dequeue()).toBe("negative-infinity");
    });
  });

  describe("data type compatibility", () => {
    it("should work with different data types", () => {
      interface Task {
        id: string;
        description: string;
      }

      const queue = new PriorityQueue<Task>();

      queue.enqueue({ id: "1", description: "Low priority task" }, 1);
      queue.enqueue({ id: "2", description: "High priority task" }, 3);
      queue.enqueue({ id: "3", description: "Medium priority task" }, 2);

      const highPriorityTask = queue.dequeue();
      expect(highPriorityTask).toBeDefined();
      expect(highPriorityTask?.id).toBe("2");
      expect(highPriorityTask?.description).toBe("High priority task");
    });

    it("should work with numbers", () => {
      const queue = new PriorityQueue<number>();
      queue.enqueue(100, 1);
      queue.enqueue(300, 3);
      queue.enqueue(200, 2);

      expect(queue.dequeue()).toBe(300);
      expect(queue.dequeue()).toBe(200);
      expect(queue.dequeue()).toBe(100);
    });

    it("should work with arrays", () => {
      const queue = new PriorityQueue<number[]>();
      queue.enqueue([1, 2, 3], 1);
      queue.enqueue([4, 5, 6], 3);
      queue.enqueue([7, 8, 9], 2);

      expect(queue.dequeue()).toEqual([4, 5, 6]);
      expect(queue.dequeue()).toEqual([7, 8, 9]);
      expect(queue.dequeue()).toEqual([1, 2, 3]);
    });

    it("should work with null and undefined values", () => {
      const queue = new PriorityQueue<string | null | undefined>();
      queue.enqueue(null, 1);
      queue.enqueue(undefined, 3);
      queue.enqueue("string", 2);

      expect(queue.dequeue()).toBe(undefined);
      expect(queue.dequeue()).toBe("string");
      expect(queue.dequeue()).toBe(null);
    });
  });

  describe("complex scenarios", () => {
    it("should handle mixed operations", () => {
      const queue = new PriorityQueue<number>();

      queue.enqueue(10, 1);
      queue.enqueue(30, 3);
      queue.enqueue(20, 2);

      expect(queue.dequeue()).toBe(30);

      queue.enqueue(40, 4);
      queue.enqueue(15, 1.5);

      expect(queue.dequeue()).toBe(40);
      expect(queue.dequeue()).toBe(20);
      expect(queue.dequeue()).toBe(15);
      expect(queue.dequeue()).toBe(10);
      expect(queue.isEmpty).toBe(true);
    });

    it("should handle large number of elements", () => {
      const queue = new PriorityQueue<number>();
      const elements = Array.from({ length: 1000 }, (_, i) => ({
        value: i,
        priority: Math.random(),
      }));

      for (const element of elements) {
        queue.enqueue(element.value, element.priority);
      }

      expect(queue.size).toBe(1000);

      let previousPriority = Number.POSITIVE_INFINITY;
      while (!queue.isEmpty) {
        const currentPriority = queue.peekPriority();
        expect(currentPriority).toBeDefined();
        if (currentPriority !== undefined) {
          expect(currentPriority).toBeLessThanOrEqual(previousPriority);
          previousPriority = currentPriority;
        }
        queue.dequeue();
      }
    });

    it("should handle priority queue as task scheduler", () => {
      interface Task {
        name: string;
        priority: number;
        deadline: Date;
      }

      const queue = new PriorityQueue<Task>();
      const now = new Date();

      queue.enqueue(
        {
          name: "urgent",
          priority: 10,
          deadline: new Date(now.getTime() + 3_600_000),
        },
        10,
      );
      queue.enqueue(
        {
          name: "normal",
          priority: 5,
          deadline: new Date(now.getTime() + 7_200_000),
        },
        5,
      );
      queue.enqueue(
        {
          name: "low",
          priority: 1,
          deadline: new Date(now.getTime() + 10_800_000),
        },
        1,
      );

      const firstTask = queue.dequeue();
      expect(firstTask?.name).toBe("urgent");
      expect(firstTask?.priority).toBe(10);
    });

    it("should handle dynamic priority updates via re-enqueue", () => {
      const queue = new PriorityQueue<string>();
      queue.enqueue("task1", 1);
      queue.enqueue("task2", 2);
      queue.enqueue("task3", 3);

      const task = queue.dequeue();
      expect(task).toBe("task3");

      queue.enqueue("task3", 0.5);

      expect(queue.dequeue()).toBe("task2");
      expect(queue.dequeue()).toBe("task1");
      expect(queue.dequeue()).toBe("task3");
    });
  });

  describe("comparator", () => {
    it("should dequeue lower priorities first with a min-heap comparator", () => {
      const queue = new PriorityQueue<string>(
        undefined,
        (a, b) => a.priority - b.priority,
      );
      queue.enqueue("high", 10);
      queue.enqueue("low", 1);
      queue.enqueue("medium", 5);
      expect(queue.peek()).toBe("low");
      expect(queue.dequeue()).toBe("low");
      expect(queue.dequeue()).toBe("medium");
      expect(queue.dequeue()).toBe("high");
      expect(queue.dequeue()).toBeUndefined();
    });

    it("should heapify initial elements with the comparator", () => {
      const queue = new PriorityQueue<string>(
        [
          { value: "c", priority: 3 },
          { value: "a", priority: 1 },
          { value: "e", priority: 5 },
          { value: "b", priority: 2 },
          { value: "d", priority: 4 },
        ],
        (a, b) => a.priority - b.priority,
      );
      const order: (string | undefined)[] = [];
      while (!queue.isEmpty) {
        order.push(queue.dequeue());
      }
      expect(order).toEqual(["a", "b", "c", "d", "e"]);
    });

    it("should break ties with the comparator", () => {
      const queue = new PriorityQueue<{ name: string; order: number }>(
        undefined,
        (a, b) => b.priority - a.priority || a.value.order - b.value.order,
      );
      queue.enqueue({ name: "first", order: 0 }, 1);
      queue.enqueue({ name: "second", order: 1 }, 1);
      queue.enqueue({ name: "urgent", order: 2 }, 9);
      queue.enqueue({ name: "third", order: 3 }, 1);
      queue.enqueue({ name: "fourth", order: 4 }, 1);
      const names: string[] = [];
      while (!queue.isEmpty) {
        names.push(queue.dequeue()?.name ?? "");
      }
      expect(names).toEqual(["urgent", "first", "second", "third", "fourth"]);
    });

    it("should order by value when the comparator ignores priority", () => {
      const queue = new PriorityQueue<string>(undefined, (a, b) =>
        a.value.localeCompare(b.value),
      );
      queue.enqueue("pear", 0);
      queue.enqueue("apple", 0);
      queue.enqueue("fig", 0);
      expect(queue.dequeue()).toBe("apple");
      expect(queue.dequeue()).toBe("fig");
      expect(queue.dequeue()).toBe("pear");
    });

    it("should keep the default ordering when the comparator is omitted", () => {
      const queue = new PriorityQueue<string>([
        { value: "low", priority: 1 },
        { value: "high", priority: 3 },
      ]);
      queue.enqueue("medium", 2);
      expect(queue.dequeue()).toBe("high");
      expect(queue.dequeue()).toBe("medium");
      expect(queue.dequeue()).toBe("low");
    });
  });
});
