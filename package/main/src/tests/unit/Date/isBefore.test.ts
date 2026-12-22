import { isBefore } from "@/Date/isBefore";

describe("isBefore", () => {
  it("returns true when the date is earlier without unit", () => {
    expect(
      isBefore(
        new Date(2025, 3, 15, 10, 30, 45, 123),
        new Date(2025, 3, 15, 10, 30, 45, 124),
      ),
    ).toBe(true);
  });

  it("returns false for identical timestamps without unit", () => {
    const date = new Date(2025, 3, 15, 10, 30, 45, 123);
    expect(isBefore(date, new Date(date.getTime()))).toBe(false);
  });

  it("returns false when the date is later without unit", () => {
    expect(isBefore(new Date(2025, 3, 16), new Date(2025, 3, 15))).toBe(false);
  });

  it("returns false within the same day when unit is day", () => {
    expect(
      isBefore(new Date(2025, 3, 15, 1), new Date(2025, 3, 15, 23, 59), "day"),
    ).toBe(false);
  });

  it("returns true for the previous day when unit is day", () => {
    expect(
      isBefore(
        new Date(2025, 3, 15, 23, 59),
        new Date(2025, 3, 16, 0, 0),
        "day",
      ),
    ).toBe(true);
  });

  it("returns false within the same Sunday-start week", () => {
    expect(isBefore(new Date(2025, 3, 13), new Date(2025, 3, 19), "week")).toBe(
      false,
    );
  });

  it("returns true across a week boundary", () => {
    expect(isBefore(new Date(2025, 3, 19), new Date(2025, 3, 20), "week")).toBe(
      true,
    );
  });

  it("compares at month, quarter and year granularity", () => {
    expect(isBefore(new Date(2025, 3, 30), new Date(2025, 4, 1), "month")).toBe(
      true,
    );
    expect(
      isBefore(new Date(2025, 3, 1), new Date(2025, 5, 30), "quarter"),
    ).toBe(false);
    expect(isBefore(new Date(2025, 11, 31), new Date(2026, 0, 1), "year")).toBe(
      true,
    );
  });

  it("compares at second, minute and hour granularity", () => {
    expect(
      isBefore(
        new Date(2025, 3, 15, 10, 30, 45, 0),
        new Date(2025, 3, 15, 10, 30, 45, 999),
        "second",
      ),
    ).toBe(false);
    expect(
      isBefore(
        new Date(2025, 3, 15, 10, 30, 59),
        new Date(2025, 3, 15, 10, 31),
        "minute",
      ),
    ).toBe(true);
    expect(
      isBefore(
        new Date(2025, 3, 15, 10),
        new Date(2025, 3, 15, 10, 59),
        "hour",
      ),
    ).toBe(false);
  });
});

describe("isBefore where a clock is turned back", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("orders the two passes of a repeated hour", () => {
    vi.stubEnv("TZ", "America/New_York");
    const first = new Date("2025-11-02T05:30:00Z");
    const second = new Date("2025-11-02T06:30:00Z");
    for (const unit of ["hour", "minute", "second"] as const) {
      expect(isBefore(first, second, unit)).toBe(true);
      expect(isBefore(second, first, unit)).toBe(false);
    }
    expect(isBefore(first, second, "day")).toBe(false);
  });
});
