import { quickSortSimple } from "@/Simple/Array/quickSortSimple";

describe("quickSortSimple", () => {
  it("returns empty array when sorting empty array", () => {
    expect(quickSortSimple([])).toEqual([]);
  });
  it("handles startID outside array bounds", () => {
    expect(quickSortSimple([3, 1, 4], undefined, -1, 2)).toEqual([1, 3, 4]);
    expect(quickSortSimple([3, 1, 4], undefined, 4, 2)).toEqual([1, 3, 4]);
  });

  it("handles endID outside array bounds", () => {
    expect(quickSortSimple([3, 1, 4], undefined, 0, 5)).toEqual([1, 3, 4]);
  });

  it("handles startID greater than endID", () => {
    expect(quickSortSimple([3, 1, 4], undefined, 2, 1)).toEqual([1, 3, 4]);
  });

  it("sorts the whole array for a startID at or after its end", () => {
    expect(quickSortSimple([3, 1, 4], undefined, 3, 3)).toEqual([1, 3, 4]);
    expect(quickSortSimple([3, 1, 4], undefined, 3, 5)).toEqual([1, 3, 4]);
    expect(quickSortSimple([3, 1, 4], undefined, 2.5)).toEqual([1, 3, 4]);
  });

  it("sorts up to the end for a negative endID", () => {
    expect(quickSortSimple([3, 1, 4, 2], undefined, 0, -1)).toEqual([
      1, 2, 3, 4,
    ]);
  });

  it("changes nothing for a range of one element", () => {
    expect(quickSortSimple([3, 1, 4], undefined, 1, 1)).toEqual([3, 1, 4]);
    expect(quickSortSimple([3, 1], undefined, 0, 0)).toEqual([3, 1]);
  });
});
