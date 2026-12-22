import { weightedChoice } from "@/Random/weightedChoice";

describe("weightedChoice", () => {
  it("returns one of the weighted values", () => {
    const items = [
      { value: "a", weight: 1 },
      { value: "b", weight: 1 },
    ];
    const allowed = new Set(["a", "b"]);
    for (let index = 0; index < 50; index += 1) {
      expect(allowed.has(weightedChoice(items))).toBe(true);
    }
  });

  it("favors heavier weights statistically", () => {
    const items = [
      { value: "a", weight: 1 },
      { value: "b", weight: 9 },
    ];
    let bCount = 0;
    const trials = 2000;
    for (let index = 0; index < trials; index += 1) {
      if (weightedChoice(items) === "b") {
        bCount += 1;
      }
    }
    expect(bCount / trials).toBeGreaterThan(0.8);
  });

  it("ignores non-positive weights", () => {
    const items = [
      { value: "skip", weight: 0 },
      { value: "winner", weight: 5 },
    ];
    for (let index = 0; index < 50; index += 1) {
      expect(weightedChoice(items)).toBe("winner");
    }
  });

  it("treats negative weights as ignored", () => {
    const items = [
      { value: "a", weight: -3 },
      { value: "b", weight: 5 },
    ];
    for (let index = 0; index < 50; index += 1) {
      expect(weightedChoice(items)).toBe("b");
    }
  });

  it("throws when no item has a positive weight", () => {
    const error = new TypeError(
      "weightedChoice needs an item with a positive weight",
    );
    for (const weights of [[], [0], [0, -0], [-1, Number.NaN]]) {
      expect(() =>
        weightedChoice(weights.map((weight) => ({ value: "a", weight }))),
      ).toThrow(error);
    }
  });

  it("follows the weights when their total overflows", () => {
    const random = vi.spyOn(Math, "random");
    const choose = (weights: number[], source: number) => {
      random.mockReturnValue(source);
      return weightedChoice(
        weights.map((weight, value) => ({ value, weight })),
      );
    };
    try {
      for (const weights of [
        [1e308, 1e308, 0],
        [Number.MAX_VALUE, Number.MAX_VALUE, 0],
      ]) {
        expect(choose(weights, 0)).toBe(0);
        expect(choose(weights, 0.4)).toBe(0);
        expect(choose(weights, 0.6)).toBe(1);
        expect(choose(weights, 1 - 2 ** -53)).toBe(1);
      }
      expect(choose([1e308, 5e307, 5e307], 0.6)).toBe(1);
      expect(choose([0, Number.POSITIVE_INFINITY, 0], 0.6)).toBe(1);
    } finally {
      random.mockRestore();
    }
  });

  it("returns the only item when the product rounds up to the total", () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0.6);
    try {
      expect(weightedChoice([{ value: "a", weight: Number.MIN_VALUE }])).toBe(
        "a",
      );
    } finally {
      random.mockRestore();
    }
  });

  it("gives the start of a share to the item it belongs to", () => {
    const items = [
      { value: "a", weight: 5 },
      { value: "skip", weight: -3 },
      { value: "b", weight: 5 },
    ];
    const random = vi.spyOn(Math, "random");
    try {
      random.mockReturnValue(0.49);
      expect(weightedChoice(items)).toBe("a");
      random.mockReturnValue(0.5);
      expect(weightedChoice(items)).toBe("b");
    } finally {
      random.mockRestore();
    }
  });
});
