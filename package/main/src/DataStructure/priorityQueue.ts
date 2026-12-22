/**
A priority queue implementation using a binary heap.
Higher priority values are dequeued first by default. An optional
comparator replaces the ordering, which allows min-heaps and tie-breaking.

## Features
- **enqueue(value, priority)**: Add element with priority
- **enqueueBack(value)**: Add element to the back with lowest priority
- **dequeue()**: Remove and return highest priority element
- **peek()**: View highest priority element without removing
- **peekPriority()**: View highest priority value
- **size**: Get number of elements
- **isEmpty**: Check if queue is empty
- **clear()**: Remove all elements
- **toArray()**: Get all elements as array
- **toArrayWithPriorities()**: Get all elements with priorities

## Time Complexity
- enqueue: O(log n)
- enqueueBack: O(log n), amortized with a comparator
- dequeue: O(log n)
- peek: O(1)
- peekPriority: O(1)

@example
```typescript
const queue = new PriorityQueue<string>();
queue.enqueue("low", 1);
queue.enqueue("high", 3);
queue.enqueue("medium", 2);

console.log(queue.dequeue()); // "high"
console.log(queue.dequeue()); // "medium"
console.log(queue.dequeue()); // "low"
```

@example
```typescript
// Initialize with elements
const queue = new PriorityQueue([
  { value: "task1", priority: 1 },
  { value: "task2", priority: 3 },
  { value: "task3", priority: 2 }
]);

console.log(queue.peek()); // "task2"
console.log(queue.peekPriority()); // 3
```

@template T - The type of elements stored in the queue
*/
export class PriorityQueue<T> {
  private heap: { value: T; priority: number }[] = [];
  private minPriority = 0;
  // Insertion order of back elements whose priority could not be lowered.
  private backOrders?: WeakMap<{ value: T; priority: number }, number>;
  private backCount = 0;
  // The added and the removed priorities, lowest first, since the first call
  // of enqueueBack with a comparator. Only a comparator can let the lowest
  // priority leave the queue before the others.
  private priorities?: {
    added: PriorityQueue<number>;
    removed: PriorityQueue<number>;
  };
  private readonly comparator?: (
    a: { value: T; priority: number },
    b: { value: T; priority: number },
  ) => number;

  /**
  Creates a new PriorityQueue instance.
  @param initialElements - Optional array of initial elements with priorities
  @param comparator - Optional ordering function. A negative return value
  means `a` is dequeued before `b`. When omitted, higher priority values are
  dequeued first.
  @example
  ```typescript
  const queue = new PriorityQueue<string>();
  // or
  const queue = new PriorityQueue([
    { value: "item1", priority: 10 },
    { value: "item2", priority: 5 }
  ]);
  ```
  @example
  ```typescript
  // Min-heap: lower priority values are dequeued first
  const queue = new PriorityQueue<string>(undefined, (a, b) =>
    a.priority - b.priority
  );
  queue.enqueue("high", 10);
  queue.enqueue("low", 1);
  console.log(queue.dequeue()); // "low"
  ```
  */
  constructor(
    initialElements?: { value: T; priority: number }[],
    comparator?: (
      a: { value: T; priority: number },
      b: { value: T; priority: number },
    ) => number,
  ) {
    this.comparator = comparator;
    if (!initialElements) {
      return;
    }

    this.heap = initialElements.slice();
    this.updateMinPriority();
    this.buildHeap();
  }

  /**
  Updates the minimum priority when adding elements.
  @param priority - The priority being added
  */
  private updateMinPriorityOnAdd(priority: number): void {
    // Stryker disable next-line EqualityOperator: an equal priority is the same minimum
    if (this.heap.length === 1 || priority < this.minPriority) {
      this.minPriority = priority;
    }
  }

  /**
  Updates the minimum priority from all elements (used in constructor).
  */
  private updateMinPriority(): void {
    if (this.heap.length === 0) {
      this.minPriority = 0;
      return;
    }
    // Single-pass minimum without intermediate array allocation
    let min = this.heap[0].priority;
    for (let index = 1; index < this.heap.length; index++) {
      // Stryker disable next-line EqualityOperator: an equal priority is the same minimum
      if (this.heap[index].priority < min) {
        min = this.heap[index].priority;
      }
    }
    this.minPriority = min;
  }

  /**
  Returns the lowest priority in the queue, or 0 for an empty queue.
  @returns The lowest priority
  */
  private lowestPriority(): number {
    if (this.heap.length === 0) {
      return 0;
    }
    if (this.comparator === undefined) {
      return this.minPriority;
    }
    this.priorities ??= {
      added: new PriorityQueue(
        this.heap.map(({ priority }) => ({
          value: priority,
          priority: -priority,
        })),
      ),
      removed: new PriorityQueue(),
    };
    const { added, removed } = this.priorities;
    while (removed.peekPriority() === added.peekPriority()) {
      removed.dequeue();
      added.dequeue();
    }
    // biome-ignore lint/style/noNonNullAssertion: the queue holds the priority of every element
    return added.peek()!;
  }

  /**
  Records that an element left the queue.
  @param priority - The priority of the element
  */
  private updatePrioritiesOnRemove(priority: number): void {
    if (this.priorities === undefined) {
      return;
    }
    this.priorities.removed.enqueue(priority, -priority);
    // Starting over from the heap bounds the memory for removed priorities.
    // Stryker disable next-line EqualityOperator: one removal earlier is as good
    if (this.priorities.removed.size > this.heap.length) {
      this.priorities = undefined;
    }
  }

  /**
  Checks whether the element at the first index must move above the
  element at the second index while sifting down.
  @param index - First index
  @param index_ - Second index
  @returns True if the first element comes out first
  */
  private precedes(index: number, index_: number): boolean {
    return this.comparator
      ? this.comparator(this.heap[index], this.heap[index_]) < 0
      : this.heap[index].priority > this.heap[index_].priority ||
          this.precedesInTie(index, index_);
  }

  /**
  Orders two elements of equal priority: back elements come out after the
  others and in insertion order.
  @param index - First index
  @param index_ - Second index
  @returns True if the first element comes out first
  */
  private precedesInTie(index: number, index_: number): boolean {
    const orders = this.backOrders;
    if (orders === undefined) {
      return false;
    }
    const element = this.heap[index];
    const other = this.heap[index_];
    return (
      element.priority === other.priority &&
      // Stryker disable next-line EqualityOperator: only reorders equal elements that are not back elements, which is not promised
      (orders.get(element) ?? 0) < (orders.get(other) ?? 0)
    );
  }

  /**
  Builds a heap from the current heap array.
  */
  private buildHeap(): void {
    for (
      // Stryker disable next-line ArithmeticOperator: elements without children stay in place
      let index = Math.floor(this.heap.length / 2) - 1;
      index >= 0;
      index--
    ) {
      this.heapifyDown(index);
    }
  }

  /**
  Moves an element up the heap to maintain heap property.
  @param index - The index of the element to move up
  */
  private heapifyUp(index: number): void {
    let currentIndex = index;
    while (currentIndex > 0) {
      const parentIndex = Math.floor((currentIndex - 1) / 2);
      const isOrdered = this.comparator
        ? this.comparator(this.heap[currentIndex], this.heap[parentIndex]) >= 0
        : this.heap[currentIndex].priority <= this.heap[parentIndex].priority &&
          !this.precedesInTie(currentIndex, parentIndex);
      if (isOrdered) {
        break;
      }
      this.swap(currentIndex, parentIndex);
      currentIndex = parentIndex;
    }
  }

  /**
  Moves an element down the heap to maintain heap property.
  @param index - The index of the element to move down
  */
  private heapifyDown(index: number): void {
    let currentIndex = index;
    while (true) {
      const leftChild = 2 * currentIndex + 1;
      const rightChild = 2 * currentIndex + 2;
      let largest = currentIndex;

      if (leftChild < this.heap.length && this.precedes(leftChild, largest)) {
        largest = leftChild;
      }

      if (rightChild < this.heap.length && this.precedes(rightChild, largest)) {
        largest = rightChild;
      }

      if (largest === currentIndex) {
        break;
      }

      this.swap(currentIndex, largest);
      currentIndex = largest;
    }
  }

  /**
  Swaps two elements in the heap.
  @param i - First index
  @param j - Second index
  */
  private swap(index: number, index_: number): void {
    const element = this.heap[index];
    this.heap[index] = this.heap[index_];
    this.heap[index_] = element;
  }

  /**
  Returns the number of elements in the queue.
  @returns The number of elements in the queue
  @example
  ```typescript
  const queue = new PriorityQueue<string>();
  queue.enqueue("item", 1);
  console.log(queue.size); // 1
  ```
  */
  get size(): number {
    return this.heap.length;
  }

  /**
  Checks if the queue is empty.
  @returns True if the queue is empty, false otherwise
  @example
  ```typescript
  const queue = new PriorityQueue<string>();
  console.log(queue.isEmpty); // true
  queue.enqueue("item", 1);
  console.log(queue.isEmpty); // false
  ```
  */
  get isEmpty(): boolean {
    return this.heap.length === 0;
  }

  /**
  Adds an element to the queue with a specified priority.
  Higher priority values are dequeued first.
  @param value - The value to add
  @param priority - The priority value (higher values have higher priority)
  @example
  ```typescript
  const queue = new PriorityQueue<string>();
  queue.enqueue("low", 1);
  queue.enqueue("high", 10);
  queue.enqueue("medium", 5);
  console.log(queue.dequeue()); // "high"
  ```
  */
  enqueue(value: T, priority: number): void {
    this.heap.push({ value, priority });
    this.updateMinPriorityOnAdd(priority);
    this.priorities?.added.enqueue(priority, -priority);
    this.heapifyUp(this.heap.length - 1);
  }

  /**
  Adds an element to the end of the queue with lowest priority.
  This element will be dequeued last (FIFO for equal lowest priority).
  It is assigned a priority one below the lowest one in the queue, or -1 in
  an empty queue, so with a custom comparator its position follows how the
  comparator orders that priority.
  A minimum that subtracting one does not change (such as -Infinity) is used
  as it is.

  @param value - The value to add
  @example
  ```typescript
  const queue = new PriorityQueue<string>();
  queue.enqueue("high", 10);
  queue.enqueue("medium", 5);
  queue.enqueueBack("back1");
  queue.enqueueBack("back2");
  console.log(queue.dequeue()); // "high"
  console.log(queue.dequeue()); // "medium"
  console.log(queue.dequeue()); // "back1"
  console.log(queue.dequeue()); // "back2"
  ```
  */
  enqueueBack(value: T): void {
    const minPriority = this.lowestPriority();
    const newPriority = minPriority - 1;
    const element = { value, priority: newPriority };
    // Stryker disable next-line ConditionalExpression: only reorders back elements and other elements of equal priority, which is not promised
    if (newPriority === minPriority) {
      this.backOrders ??= new WeakMap();
      this.backCount += 1;
      this.backOrders.set(element, this.backCount);
    }
    this.heap.push(element);
    this.minPriority = newPriority;
    this.priorities?.added.enqueue(newPriority, -newPriority);
    this.heapifyUp(this.heap.length - 1);
  }

  /**
  Removes and returns the element with the highest priority.
  @returns The element with highest priority, or undefined if queue is empty
  @example
  ```typescript
  const queue = new PriorityQueue<string>();
  queue.enqueue("low", 1);
  queue.enqueue("high", 10);
  console.log(queue.dequeue()); // "high"
  console.log(queue.dequeue()); // "low"
  console.log(queue.dequeue()); // undefined
  ```
  */
  dequeue(): T | undefined {
    const first = this.heap[0];
    const last = this.heap.pop();
    if (last === undefined) {
      return;
    }
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.heapifyDown(0);
    }
    this.updatePrioritiesOnRemove(first.priority);
    return first.value;
  }

  /**
  Returns the element with the highest priority without removing it.
  @returns The element with highest priority, or undefined if queue is empty
  @example
  ```typescript
  const queue = new PriorityQueue<string>();
  queue.enqueue("low", 1);
  queue.enqueue("high", 10);
  console.log(queue.peek()); // "high"
  console.log(queue.size); // 2 (element not removed)
  ```
  */
  peek(): T | undefined {
    return this.heap[0]?.value;
  }

  /**
  Returns the priority of the element with the highest priority.
  @returns The highest priority value, or undefined if queue is empty
  @example
  ```typescript
  const queue = new PriorityQueue<string>();
  queue.enqueue("low", 1);
  queue.enqueue("high", 10);
  console.log(queue.peekPriority()); // 10
  ```
  */
  peekPriority(): number | undefined {
    return this.heap[0]?.priority;
  }

  /**
  Removes all elements from the queue.
  @example
  ```typescript
  const queue = new PriorityQueue<string>();
  queue.enqueue("item1", 1);
  queue.enqueue("item2", 2);
  console.log(queue.size); // 2
  queue.clear();
  console.log(queue.size); // 0
  console.log(queue.isEmpty); // true
  ```
  */
  clear(): void {
    this.heap = [];
    this.minPriority = 0;
    this.priorities = undefined;
    this.backOrders = undefined;
  }

  /**
  Returns an array of all elements in the queue (without removing them).
  The order is not guaranteed to be sorted by priority.
  @returns Array of all elements in the queue
  @example
  ```typescript
  const queue = new PriorityQueue<string>();
  queue.enqueue("low", 1);
  queue.enqueue("high", 10);
  queue.enqueue("medium", 5);
  console.log(queue.toArray()); // ["high", "medium", "low"] (order may vary)
  ```
  */
  toArray(): T[] {
    return this.heap.map((item) => item.value);
  }

  /**
  Returns an array of all elements with their priorities.
  The order is not guaranteed to be sorted by priority.
  @returns Array of all elements with their priorities
  @example
  ```typescript
  const queue = new PriorityQueue<string>();
  queue.enqueue("low", 1);
  queue.enqueue("high", 10);
  console.log(queue.toArrayWithPriorities());
  // [{ value: "high", priority: 10 }, { value: "low", priority: 1 }] (order may vary)
  ```
  */
  toArrayWithPriorities(): { value: T; priority: number }[] {
    return this.heap.slice();
  }
}
