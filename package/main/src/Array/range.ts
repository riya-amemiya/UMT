import { getRangeLength } from "./rangeHelpers/getRangeLength";

/**
Generates an array of sequential numbers
@param start Starting number
@param end Ending number (if omitted, generates array from 0 to start)
@param step Step value (defaults to 1)
@returns Array of sequential numbers
@example range(5); // [0, 1, 2, 3, 4]
@example range(2, 10, 2); // [2, 4, 6, 8]
*/
const range = (start: number, end?: number, step = 1) => {
  if (step === 0) {
    return [];
  }

  const actualStart = end === undefined ? 0 : start;
  const actualEnd = end ?? start;

  const length = getRangeLength(actualStart, actualEnd, step);
  const array = new Array<number>(length);
  for (let index = 0; index < length; index++) {
    const value = actualStart + index * step;
    array[index] = Number((Math.round(value * 1e10) / 1e10).toFixed(10));
  }
  return array;
};
export { range };
