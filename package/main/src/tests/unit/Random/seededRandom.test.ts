import { seededRandom } from "@/Random/seededRandom";

describe("seededRandom", () => {
  it("produces values in [0, 1)", () => {
    const rand = seededRandom(42);
    for (let index = 0; index < 100; index += 1) {
      const value = rand();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("is deterministic for the same numeric seed", () => {
    const a = seededRandom(123);
    const b = seededRandom(123);
    for (let index = 0; index < 20; index += 1) {
      expect(a()).toBe(b());
    }
  });

  it("is deterministic for the same string seed", () => {
    const a = seededRandom("hello");
    const b = seededRandom("hello");
    for (let index = 0; index < 20; index += 1) {
      expect(a()).toBe(b());
    }
  });

  it("produces different streams for different seeds", () => {
    const a = seededRandom(1);
    const b = seededRandom(2);
    let differs = false;
    for (let index = 0; index < 10; index += 1) {
      if (a() !== b()) {
        differs = true;
        break;
      }
    }
    expect(differs).toBe(true);
  });

  it("handles a numeric seed of 0", () => {
    const rand = seededRandom(0);
    for (let index = 0; index < 20; index += 1) {
      const value = rand();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("handles an empty string seed", () => {
    const rand = seededRandom("");
    const value = rand();
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThan(1);
  });

  it("gives the same sequence for a seed in every version", () => {
    const sequence = (seed: number | string) => {
      const rand = seededRandom(seed);
      return [rand(), rand(), rand(), rand()];
    };
    expect(sequence(5)).toEqual([
      0.528_911_514_207_720_8, 0.288_417_153_526_097_54, 0.131_073_891_883_716,
      0.881_293_738_493_695_9,
    ]);
    expect(sequence("hello")).toEqual([
      0.347_405_880_223_959_7, 0.262_599_159_497_767_7, 0.827_850_020_956_248,
      0.880_353_214_684_873_8,
    ]);
    expect(sequence(0)).toEqual([
      0.009_765_625_232_830_644, 0.013_671_898_981_556_296,
      0.013_866_448_542_103_171, 0.598_888_558_102_771_6,
    ]);
  });
});
