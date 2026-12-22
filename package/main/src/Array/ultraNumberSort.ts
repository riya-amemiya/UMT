/**
Ultra-fast sorting specifically optimized for number arrays.
NaN values are placed last in either direction. -0 counts as less than 0, as
in the sort method of typed arrays.
@param array Array of numbers to sort
@param ascending Sort in ascending order if true, descending if false
@returns Sorted array
*/
export const ultraNumberSort = (
  array: number[],
  ascending = true,
): number[] => {
  // slice() copies through V8's fast CopyElements path and preserves the
  // source element kind (PACKED_SMI / PACKED_DOUBLE). Spread ([...array])
  // goes through the iterator protocol and can transition the result to a
  // more general element kind, which makes every later element access slower.
  const result = array.slice();

  // Stryker disable next-line EqualityOperator: the exact limit only affects speed
  if (result.length > 128 && countingSort(result, ascending)) {
    return result;
  }

  const { numberCount, negativeZeroCount } = moveNaNToEnd(result);

  // Below the crossover, quicksort beats radix sort because the radix path
  // pays a fixed cost regardless of input order: typed-array buffer
  // allocations plus up to eight LSD passes over every element. The measured
  // crossover sits around 4096 elements for both integer and floating-point
  // input. Quicksort also adapts to existing order: on nearly-sorted input the
  // insertion-sort base case runs in near-linear time.
  // Stryker disable next-line EqualityOperator: the exact limit only affects speed
  const isLong = numberCount >= 4096;
  // Stryker disable next-line ConditionalExpression,EqualityOperator: quicksort gives the same result, this only saves time
  if (numberCount <= 3) {
    orderPair(result, 0, 1, ascending);
    orderPair(result, 1, 2, ascending);
    orderPair(result, 0, 1, ascending);
  } else if (isLong) {
    float64RadixSort(result, numberCount, ascending);
  } else {
    quickSort(result, numberCount - 1, ascending);
  }
  orderZeros(result, negativeZeroCount, ascending);
  return result;
};

/**
Move NaN values behind the numbers
@returns Count of the numbers, and how many of them are -0
*/
const moveNaNToEnd = (
  array: number[],
): { numberCount: number; negativeZeroCount: number } => {
  let numberCount = array.length;
  let negativeZeroCount = 0;
  let index = 0;
  while (index < numberCount) {
    const value = array[index];
    // biome-ignore lint/suspicious/noSelfCompare: NaN detection
    if (value === value) {
      if (Object.is(value, -0)) {
        negativeZeroCount++;
      }
      index++;
    } else {
      numberCount--;
      array[index] = array[numberCount];
      array[numberCount] = Number.NaN;
    }
  }
  return { numberCount, negativeZeroCount };
};

/**
Put -0 before 0, or behind it in descending order. The comparisons of the
sorts treat both as equal, and counting sort turns -0 into 0.
@param array Sorted array
@param negativeZeroCount Count of -0 in the array before it was sorted
@param ascending Direction in which the array is sorted
*/
const orderZeros = (
  array: number[],
  negativeZeroCount: number,
  ascending: boolean,
): void => {
  if (negativeZeroCount === 0) {
    return;
  }
  const start = array.indexOf(0);
  const end = array.lastIndexOf(0) + 1;
  const negativeStart = ascending ? start : end - negativeZeroCount;
  array.fill(0, start, end);
  array.fill(-0, negativeStart, negativeStart + negativeZeroCount);
};

/**
Counting sort for integers in a small range
@returns False if the array is left as it is because another algorithm fits
better
*/
const countingSort = (array: number[], ascending: boolean): boolean => {
  const length = array.length;
  let min = array[0];
  let max = array[0];
  let negativeZeroCount = 0;
  for (let index = 0; index < length; index++) {
    const value = array[index];
    if (value !== Math.floor(value)) {
      return false;
    }
    min = Math.min(min, value);
    max = Math.max(max, value);
    if (Object.is(value, -0)) {
      negativeZeroCount++;
    }
  }

  const range = max - min + 1;
  // Not `range > length * 2`, because the range of infinities is NaN
  const isDense = range <= length * 2;
  if (!isDense) {
    return false;
  }

  const counts = new Uint32Array(range);
  // Stryker disable next-line EqualityOperator: a missing number adds to no count
  for (let index = 0; index < length; index++) {
    counts[array[index] - min]++;
  }

  let start = 0;
  for (let step = 0; start < length; step++) {
    const offset = ascending ? step : range - 1 - step;
    const value = offset + min;
    const end = start + counts[offset];
    // Writing the first copy unconditionally spares a branch that is hard to
    // predict. The next value overwrites it when the count is 0.
    array[start] = value;
    for (let index = start + 1; index < end; index++) {
      array[index] = value;
    }
    start = end;
  }
  orderZeros(array, negativeZeroCount, ascending);
  return true;
};

const SIGN_BIT = 0x80_00_00_00;

/**
IEEE 754 Float64 radix sort
Works on all number types (integers and floats) by treating
the 64-bit IEEE 754 bit pattern as a sortable unsigned integer.

Bit transformation:
- Positive numbers (sign bit 0): flip only the sign bit
- Negative numbers (sign bit 1): flip ALL 64 bits
After this transformation, unsigned integer comparison matches
the original floating-point numerical order.
@param array Array whose first `count` elements are numbers
@param count Count of the numbers to sort
@param ascending Sort in ascending order if true, descending if false
*/
const float64RadixSort = (
  array: number[],
  count: number,
  ascending: boolean,
): void => {
  const values = new Float64Array(count);
  let source = new Uint32Array(values.buffer, values.byteOffset, count * 2);
  let destination = new Uint32Array(count * 2);

  // Eight 256-entry histograms (one per byte) packed into a single array.
  // Histogram for pass p occupies the range [p << 8, (p << 8) + 256).
  const histograms = new Uint32Array(256 * 8);

  // Single pass: copy each value into the typed buffer, transform its IEEE 754
  // bit pattern into a sortable unsigned form, and tally all eight byte
  // histograms at once. The byte multiset at each position is invariant under
  // the stable reorderings the radix passes perform, so counting up front is
  // equivalent to counting per pass.
  for (let index = 0; index < count; index++) {
    values[index] = array[index];
    const word = index * 2;
    let low = source[word];
    let high = source[word + 1];
    if (high & SIGN_BIT) {
      low = ~low;
      high = ~high;
    } else {
      high ^= SIGN_BIT;
    }
    source[word] = low;
    source[word + 1] = high;
    histograms[byteAt(low, 0)]++;
    histograms[256 + byteAt(low, 8)]++;
    histograms[512 + byteAt(low, 16)]++;
    histograms[768 + byteAt(low, 24)]++;
    histograms[1024 + byteAt(high, 0)]++;
    histograms[1280 + byteAt(high, 8)]++;
    histograms[1536 + byteAt(high, 16)]++;
    histograms[1792 + byteAt(high, 24)]++;
  }

  // 8-pass LSD radix sort (8 bits per pass)
  // Passes 0-3: low 32-bit word (index i*2)
  // Passes 4-7: high 32-bit word (index i*2+1)
  for (let pass = 0; pass < 8; pass++) {
    const base = pass << 8;
    const wordOffset = pass >> 2;
    const shift = (pass & 3) << 3;

    // Stryker disable next-line BlockStatement,ConditionalExpression: a stable pass over equal bytes changes nothing, skipping it saves time
    if (histograms[base + byteAt(source[wordOffset], shift)] === count) {
      continue;
    }

    // Prefix sum
    for (let index = base + 1; index < base + 256; index++) {
      histograms[index] += histograms[index - 1];
    }

    // Scatter (backward for stability)
    for (let from = source.length - 2; from >= 0; from -= 2) {
      const byte = byteAt(source[from + wordOffset], shift);
      const to = --histograms[base + byte] * 2;
      destination[to] = source[from];
      destination[to + 1] = source[from + 1];
    }

    // Ping-pong swap
    const temporary = source;
    source = destination;
    destination = temporary;
  }

  // Reverse the bit transformation and copy each value back in one pass
  const sorted = new Float64Array(source.buffer, source.byteOffset, count);
  for (let index = 0; index < count; index++) {
    const word = index * 2;
    const high = source[word + 1];
    if (high & SIGN_BIT) {
      source[word + 1] = high ^ SIGN_BIT;
    } else {
      source[word] = ~source[word];
      source[word + 1] = ~high;
    }
    array[ascending ? index : count - 1 - index] = sorted[index];
  }
};

/**
Read the byte that starts at bit `shift` of a 32-bit word
*/
const byteAt = (word: number, shift: number): number => {
  // Stryker disable next-line BitwiseOperator: the mask drops the sign bits that >> would copy
  const shifted = word >>> shift;
  return shifted & 0xff;
};

/**
Optimized quicksort for numbers
@param array Array to sort in place
@param last Index of the last element to sort
@param ascending Sort in ascending order if true, descending if false
*/
const quickSort = (array: number[], last: number, ascending: boolean): void => {
  const stack = [0, last];

  while (stack.length > 0) {
    // biome-ignore lint/style/noNonNullAssertion: bounds are pushed in pairs
    const high = stack.pop()!;
    // biome-ignore lint/style/noNonNullAssertion: bounds are pushed in pairs
    const low = stack.pop()!;

    if (high - low < 16) {
      insertionSort(array, low, high, ascending);
      continue;
    }

    const pivot = partition(array, low, high, ascending);
    // Stryker disable next-line ArithmeticOperator: the right part is sorted first, so parts that overlap by one number still end up in order
    stack.push(low, pivot - 1, pivot + 1, high);
  }
};

/**
Numeric insertion sort
*/
const insertionSort = (
  array: number[],
  low: number,
  high: number,
  ascending: boolean,
): void => {
  // One loop per direction, because this comparison is the hottest one
  if (ascending) {
    for (let index = low + 1; index <= high; index++) {
      const key = array[index];
      let hole = index - 1;
      while (hole >= low && array[hole] > key) {
        array[hole + 1] = array[hole];
        hole--;
      }
      array[hole + 1] = key;
    }
  } else {
    for (let index = low + 1; index <= high; index++) {
      const key = array[index];
      let hole = index - 1;
      while (hole >= low && array[hole] < key) {
        array[hole + 1] = array[hole];
        hole--;
      }
      array[hole + 1] = key;
    }
  }
};

/**
Numeric partition with median-of-three pivot
@returns Index of the pivot
*/
const partition = (
  array: number[],
  low: number,
  high: number,
  ascending: boolean,
): number => {
  const middle = (low + high) >> 1;
  orderPair(array, low, middle, ascending);
  orderPair(array, low, high, ascending);
  orderPair(array, middle, high, ascending);

  // Keep the pivot out of the way. The ordered ends stop both scans below.
  const pivotIndex = high - 1;
  swap(array, middle, pivotIndex);
  const pivot = array[pivotIndex];

  let left = low;
  let right = pivotIndex;
  while (true) {
    if (ascending) {
      while (array[++left] < pivot) {
        // Continue
      }
      while (array[--right] > pivot) {
        // Continue
      }
    } else {
      while (array[++left] > pivot) {
        // Continue
      }
      while (array[--right] < pivot) {
        // Continue
      }
    }
    // Stryker disable next-line EqualityOperator: the scans only meet on a number equal to the pivot, which may go to either side
    if (left >= right) {
      break;
    }
    swap(array, left, right);
  }

  swap(array, left, pivotIndex);
  return left;
};

/**
Swap two elements that are in the wrong order
*/
const orderPair = (
  array: number[],
  first: number,
  second: number,
  ascending: boolean,
): void => {
  const a = array[first];
  const b = array[second];
  // Stryker disable next-line EqualityOperator: swapping equal numbers only affects the order of 0 and -0, which orderZeros sets
  if (ascending ? a > b : a < b) {
    swap(array, first, second);
  }
};

const swap = (array: number[], first: number, second: number): void => {
  const temporary = array[first];
  array[first] = array[second];
  array[second] = temporary;
};
