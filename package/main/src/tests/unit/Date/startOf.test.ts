import { startOf } from "@/Date/startOf";

describe("startOf", () => {
  it("zeros milliseconds for second", () => {
    const result = startOf(new Date(2025, 3, 15, 10, 30, 45, 123), "second");
    expect(result.getMilliseconds()).toBe(0);
    expect(result.getSeconds()).toBe(45);
  });

  it("zeros seconds for minute", () => {
    const result = startOf(new Date(2025, 3, 15, 10, 30, 45, 123), "minute");
    expect(result.getSeconds()).toBe(0);
    expect(result.getMilliseconds()).toBe(0);
  });

  it("zeros minutes for hour", () => {
    const result = startOf(new Date(2025, 3, 15, 10, 30, 45, 123), "hour");
    expect(result.getMinutes()).toBe(0);
    expect(result.getSeconds()).toBe(0);
    expect(result.getMilliseconds()).toBe(0);
  });

  it("zeros hours for day", () => {
    const result = startOf(new Date(2025, 3, 15, 10, 30), "day");
    expect(result.getHours()).toBe(0);
    expect(result.getMinutes()).toBe(0);
    expect(result.getSeconds()).toBe(0);
    expect(result.getMilliseconds()).toBe(0);
  });

  it("returns Sunday for week", () => {
    const result = startOf(new Date(2025, 3, 16), "week");
    expect(result.getDay()).toBe(0);
    expect(result.getHours()).toBe(0);
  });

  it("returns first day for month", () => {
    const result = startOf(new Date(2025, 3, 15), "month");
    expect(result.getDate()).toBe(1);
    expect(result.getMonth()).toBe(3);
    expect(result.getHours()).toBe(0);
  });

  it("returns first day of quarter for January date", () => {
    const result = startOf(new Date(2025, 0, 31), "quarter");
    expect(result.getMonth()).toBe(0);
    expect(result.getDate()).toBe(1);
  });

  it("returns first day of quarter for May date", () => {
    const result = startOf(new Date(2025, 4, 31), "quarter");
    expect(result.getMonth()).toBe(3);
    expect(result.getDate()).toBe(1);
  });

  it("returns first day of quarter for August date", () => {
    const result = startOf(new Date(2025, 7, 31), "quarter");
    expect(result.getMonth()).toBe(6);
    expect(result.getDate()).toBe(1);
  });

  it("returns first day of quarter for November date", () => {
    const result = startOf(new Date(2025, 10, 30), "quarter");
    expect(result.getMonth()).toBe(9);
    expect(result.getDate()).toBe(1);
  });

  it("returns Jan 1 for year", () => {
    const result = startOf(new Date(2025, 5, 15), "year");
    expect(result.getMonth()).toBe(0);
    expect(result.getDate()).toBe(1);
    expect(result.getHours()).toBe(0);
  });

  it("drops the time of day for week and larger units", () => {
    const date = new Date(2025, 4, 15, 10, 30, 45, 123);
    expect(startOf(date, "week")).toEqual(new Date(2025, 4, 11));
    expect(startOf(date, "month")).toEqual(new Date(2025, 4, 1));
    expect(startOf(date, "quarter")).toEqual(new Date(2025, 3, 1));
    expect(startOf(date, "year")).toEqual(new Date(2025, 0, 1));
  });

  it("returns the date unchanged for an unknown unit", () => {
    const input = new Date(2025, 3, 15, 10, 30);
    // @ts-expect-error
    const result = startOf(input, "unknown");
    expect(result.getTime()).toBe(input.getTime());
  });
});

describe("startOf where a clock is turned back", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    // 01:00-02:00 occurs twice.
    ["America/New_York", "2025-11-02T05:30:45.123Z", "2025-11-02T05:00:00Z"],
    ["America/New_York", "2025-11-02T06:30:45.123Z", "2025-11-02T06:00:00Z"],
    ["America/New_York", "2025-11-02T06:00:00.000Z", "2025-11-02T06:00:00Z"],
    ["America/New_York", "1969-10-26T06:30:45.123Z", "1969-10-26T06:00:00Z"],
    // 01:00-03:00 occurs twice.
    ["Antarctica/Troll", "2025-10-26T00:30:45.123Z", "2025-10-26T00:00:00Z"],
    ["Antarctica/Troll", "2025-10-26T01:30:45.123Z", "2025-10-26T01:00:00Z"],
    ["Antarctica/Troll", "2025-10-26T02:30:45.123Z", "2025-10-26T02:00:00Z"],
    // 01:30-02:00 occurs twice, so the hour from 01:00 takes 90 minutes.
    ["Australia/Lord_Howe", "2025-04-05T14:45:45.123Z", "2025-04-05T14:00:00Z"],
    ["Australia/Lord_Howe", "2025-04-05T15:15:45.123Z", "2025-04-05T14:00:00Z"],
    ["Asia/Tokyo", "2025-11-02T06:30:45.123Z", "2025-11-02T06:00:00Z"],
    ["UTC", "2025-11-02T06:30:45.123Z", "2025-11-02T06:00:00Z"],
    ["Pacific/Apia", "2020-04-04T14:30:45.123Z", "2020-04-04T14:00:00Z"],
  ])("returns the pass of the input in %s at %s", (zone, input, hour) => {
    vi.stubEnv("TZ", zone);
    const date = new Date(input);
    const minute = `${input.slice(0, 16)}:00Z`;
    const second = `${input.slice(0, 19)}Z`;
    expect(startOf(date, "hour")).toEqual(new Date(hour));
    expect(startOf(date, "minute")).toEqual(new Date(minute));
    expect(startOf(date, "second")).toEqual(new Date(second));
  });

  it("never returns the start of another hour", () => {
    vi.stubEnv("TZ", "America/St_Johns");
    // Clocks went from 00:01 back to 23:01 on the day before.
    const result = startOf(new Date("2010-11-07T03:15:00Z"), "hour");
    expect([result.getDate(), result.getHours()]).toEqual([6, 23]);
  });

  it("starts the day at the first midnight", () => {
    vi.stubEnv("TZ", "America/Havana");
    expect(startOf(new Date("2025-11-02T05:30:00Z"), "day")).toEqual(
      new Date("2025-11-02T04:00:00Z"),
    );
  });

  it("starts an hour at the end of the skipped part", () => {
    vi.stubEnv("TZ", "Australia/Lord_Howe");
    // Clocks went from 02:00 to 02:30.
    expect(startOf(new Date("2025-10-04T15:45:00Z"), "hour")).toEqual(
      new Date("2025-10-04T15:30:00Z"),
    );
  });

  it("returns an Invalid Date for an Invalid Date", () => {
    expect(startOf(new Date(Number.NaN), "hour").getTime()).toBeNaN();
  });
});
