import { endOf } from "@/Date/endOf";

describe("endOf", () => {
  it("sets milliseconds to 999 for second", () => {
    const result = endOf(new Date(2025, 3, 15, 10, 30, 45, 0), "second");
    expect(result.getMilliseconds()).toBe(999);
    expect(result.getSeconds()).toBe(45);
  });

  it("sets to 59.999 for minute", () => {
    const result = endOf(new Date(2025, 3, 15, 10, 30, 0, 0), "minute");
    expect(result.getSeconds()).toBe(59);
    expect(result.getMilliseconds()).toBe(999);
  });

  it("sets to xx:59:59.999 for hour", () => {
    const result = endOf(new Date(2025, 3, 15, 10, 0, 0, 0), "hour");
    expect(result.getMinutes()).toBe(59);
    expect(result.getSeconds()).toBe(59);
    expect(result.getMilliseconds()).toBe(999);
  });

  it("sets to 23:59:59.999 for day", () => {
    const result = endOf(new Date(2025, 3, 15, 0, 0, 0, 0), "day");
    expect(result.getHours()).toBe(23);
    expect(result.getMinutes()).toBe(59);
    expect(result.getSeconds()).toBe(59);
    expect(result.getMilliseconds()).toBe(999);
  });

  it("returns Saturday end for week", () => {
    const result = endOf(new Date(2025, 3, 16), "week");
    expect(result.getDay()).toBe(6);
    expect(result.getHours()).toBe(23);
  });

  it("returns last day for month", () => {
    const result = endOf(new Date(2025, 3, 1), "month");
    expect(result.getDate()).toBe(30);
    expect(result.getMonth()).toBe(3);
  });

  it("returns Feb 28 for non-leap February", () => {
    const result = endOf(new Date(2025, 1, 1), "month");
    expect(result.getDate()).toBe(28);
  });

  it("returns Feb 29 for leap February", () => {
    const result = endOf(new Date(2024, 1, 1), "month");
    expect(result.getDate()).toBe(29);
  });

  it("returns last day of Q1 quarter", () => {
    const result = endOf(new Date(2025, 0, 1), "quarter");
    expect(result.getMonth()).toBe(2);
    expect(result.getDate()).toBe(31);
  });

  it("returns last day of Q2 quarter", () => {
    const result = endOf(new Date(2025, 3, 1), "quarter");
    expect(result.getMonth()).toBe(5);
    expect(result.getDate()).toBe(30);
  });

  it("returns last day of Q3 quarter", () => {
    const result = endOf(new Date(2025, 6, 1), "quarter");
    expect(result.getMonth()).toBe(8);
    expect(result.getDate()).toBe(30);
  });

  it("returns last day of Q4 quarter", () => {
    const result = endOf(new Date(2025, 9, 1), "quarter");
    expect(result.getMonth()).toBe(11);
    expect(result.getDate()).toBe(31);
  });

  it("returns Dec 31 for year", () => {
    const result = endOf(new Date(2025, 5, 15), "year");
    expect(result.getMonth()).toBe(11);
    expect(result.getDate()).toBe(31);
    expect(result.getHours()).toBe(23);
  });

  it("returns the date unchanged for an unknown unit", () => {
    const input = new Date(2025, 3, 15, 10, 30);
    // @ts-expect-error
    const result = endOf(input, "unknown");
    expect(result.getTime()).toBe(input.getTime());
  });
});

describe("endOf where a clock changes", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    // 01:00-02:00 occurs twice.
    ["America/New_York", "2025-11-02T05:30:45.123Z", "2025-11-02T05:59"],
    ["America/New_York", "2025-11-02T06:30:45.123Z", "2025-11-02T06:59"],
    // 01:30-02:00 occurs twice.
    ["Australia/Lord_Howe", "2025-04-05T15:15:45.123Z", "2025-04-05T15:29"],
    ["Asia/Tokyo", "2025-11-02T06:30:45.123Z", "2025-11-02T06:59"],
    ["UTC", "2025-11-02T06:30:45.123Z", "2025-11-02T06:59"],
    ["Pacific/Apia", "2020-04-04T14:30:45.123Z", "2020-04-04T14:59"],
  ])("returns the pass of the input in %s at %s", (zone, input, hour) => {
    vi.stubEnv("TZ", zone);
    const date = new Date(input);
    const minute = `${input.slice(0, 16)}:59.999Z`;
    const second = `${input.slice(0, 19)}.999Z`;
    expect(endOf(date, "hour")).toEqual(new Date(`${hour}:59.999Z`));
    expect(endOf(date, "minute")).toEqual(new Date(minute));
    expect(endOf(date, "second")).toEqual(new Date(second));
  });

  it("ends an hour that is prolonged by half an hour at its last minute", () => {
    vi.stubEnv("TZ", "Asia/Colombo");
    // Clocks went from 00:30 back to 00:00 on April 15, 2006.
    expect(endOf(new Date("2006-04-14T18:15:00Z"), "hour")).toEqual(
      new Date("2006-04-14T19:29:59.999Z"),
    );
  });

  it("ends the day after its last hour has occurred twice", () => {
    vi.stubEnv("TZ", "America/Santiago");
    // Clocks went from 24:00 on Saturday, April 5 back to 23:00.
    const end = new Date("2025-04-06T03:59:59.999Z");
    for (const time of ["2025-04-05T15:00:00Z", "2025-04-06T03:30:00Z"]) {
      expect(endOf(new Date(time), "day")).toEqual(end);
      expect(endOf(new Date(time), "week")).toEqual(end);
    }
  });

  it("ends the day before its skipped last hour", () => {
    vi.stubEnv("TZ", "America/Nuuk");
    // Clocks went from 23:00 on Saturday, March 29 to 24:00.
    const end = new Date("2025-03-30T00:59:59.999Z");
    expect(endOf(new Date(2025, 2, 29, 10), "day")).toEqual(end);
    expect(endOf(new Date(2025, 2, 24, 23, 30), "week")).toEqual(end);
    expect(endOf(new Date(2025, 2, 28, 23, 30), "day")).toEqual(
      new Date(2025, 2, 28, 23, 59, 59, 999),
    );
  });

  it("ends the month before a skipped last day", () => {
    vi.stubEnv("TZ", "Pacific/Kiritimati");
    // Saturday, December 31, 1994 did not exist.
    const end = new Date(1994, 11, 30, 23, 59, 59, 999);
    for (const unit of ["week", "month", "quarter", "year"] as const) {
      expect(endOf(new Date(1994, 11, 29), unit)).toEqual(end);
    }
  });
});
