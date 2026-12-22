import { birthday } from "@/Date/birthday";

describe("birthday", () => {
  beforeEach(() => {
    // Mock current date to 2025-04-04
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2025-04-04"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should calculate age correctly for past birthday this year", () => {
    // Someone born on January 1, 2000 would be 25 on April 4, 2025
    expect(birthday(2000, 1, 1)).toBe(25);
  });

  it("should calculate age correctly for future birthday this year", () => {
    // Someone born on December 31, 2000 would still be 24 on April 4, 2025
    expect(birthday(2000, 12, 31)).toBe(24);
  });

  it("should handle timezone offset", () => {
    // Test with default timezone (UTC+9)
    expect(birthday(2000, 1, 1)).toBe(25);
    // Test with different timezone (UTC+0)
    expect(birthday(2000, 1, 1, 0)).toBe(25);
  });
});

describe("birthday on hosts in different time zones", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it.each([
    ["Asia/Tokyo", -540],
    ["UTC", 0],
    ["America/Los_Angeles", 480],
  ])("should raise the age at midnight in Japan in %s", (zone, offset) => {
    vi.stubEnv("TZ", zone);
    expect(new Date(2025, 0, 1).getTimezoneOffset()).toBe(offset);

    // 15:00 and 23:59:59 in Japan on the day before the birthday
    for (const time of ["2025-04-04T06:00:00Z", "2025-04-04T14:59:59Z"]) {
      vi.setSystemTime(new Date(time));
      expect(birthday(2000, 4, 5)).toBe(24);
    }
    // 00:00 and 23:59:59 in Japan on the birthday
    for (const time of ["2025-04-04T15:00:00Z", "2025-04-05T14:59:59Z"]) {
      vi.setSystemTime(new Date(time));
      expect(birthday(2000, 4, 5)).toBe(25);
    }
  });
});
