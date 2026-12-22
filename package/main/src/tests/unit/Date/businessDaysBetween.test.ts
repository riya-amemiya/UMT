import { addBusinessDays } from "@/Date/addBusinessDays";
import { businessDaysBetween } from "@/Date/businessDaysBetween";
import { isSameDay } from "@/Date/isSameDay";

describe("businessDaysBetween", () => {
  it("returns 0 for the same day", () => {
    expect(
      businessDaysBetween(new Date(2025, 3, 21, 9), new Date(2025, 3, 21, 18)),
    ).toBe(0);
  });

  it("excludes the start day and includes the end day", () => {
    expect(
      businessDaysBetween(new Date(2025, 3, 21), new Date(2025, 3, 22)),
    ).toBe(1);
    expect(
      businessDaysBetween(new Date(2025, 3, 21), new Date(2025, 3, 25)),
    ).toBe(4);
  });

  it("skips weekends", () => {
    expect(
      businessDaysBetween(new Date(2025, 3, 18), new Date(2025, 3, 21)),
    ).toBe(1);
    expect(
      businessDaysBetween(new Date(2025, 3, 18), new Date(2025, 3, 20)),
    ).toBe(0);
    expect(
      businessDaysBetween(new Date(2025, 3, 21), new Date(2025, 4, 2)),
    ).toBe(9);
  });

  it("skips holidays", () => {
    expect(
      businessDaysBetween(new Date(2025, 3, 21), new Date(2025, 3, 25), [
        new Date(2025, 3, 23, 15),
      ]),
    ).toBe(3);
  });

  it("returns a negative count when end is before start", () => {
    expect(
      businessDaysBetween(new Date(2025, 3, 21), new Date(2025, 3, 18)),
    ).toBe(-1);
    expect(
      businessDaysBetween(new Date(2025, 3, 25), new Date(2025, 3, 21)),
    ).toBe(-4);
  });

  it("returns 0 rather than -0 for a weekend-only backward range", () => {
    expect(
      Object.is(
        businessDaysBetween(new Date(2025, 3, 20), new Date(2025, 3, 19)),
        0,
      ),
    ).toBe(true);
  });

  it("ignores the time of day", () => {
    expect(
      businessDaysBetween(
        new Date(2025, 3, 21, 23, 59),
        new Date(2025, 3, 22, 0, 1),
      ),
    ).toBe(1);
  });

  it("is the inverse of addBusinessDays", () => {
    const holidays = [new Date(2025, 3, 29)];
    const start = new Date(2025, 3, 18, 9, 30);
    for (const amount of [-12, -5, -1, 1, 3, 7, 15]) {
      const end = addBusinessDays(start, amount, holidays);
      const count = businessDaysBetween(start, end, holidays);
      expect(count).toBe(amount);
      expect(isSameDay(addBusinessDays(start, count, holidays), end)).toBe(
        true,
      );
    }
  });

  it("counts a year of weekdays without walking each day", () => {
    expect(
      businessDaysBetween(new Date(2025, 3, 18), new Date(2026, 3, 18)),
    ).toBe(260);
    expect(
      businessDaysBetween(new Date(2025, 3, 18), new Date(2035, 3, 18)),
    ).toBe(2608);
  });

  it("subtracts weekday holidays once, including duplicates", () => {
    expect(
      businessDaysBetween(new Date(2025, 3, 21), new Date(2025, 3, 25), [
        new Date(2025, 3, 23),
        new Date(2025, 3, 23, 15),
      ]),
    ).toBe(3);
    expect(
      businessDaysBetween(new Date(2025, 3, 18), new Date(2026, 3, 18), [
        new Date(2025, 4, 5),
        new Date(2025, 11, 25),
      ]),
    ).toBe(258);
  });

  it("ignores weekend holidays and holidays outside the open-closed range", () => {
    expect(
      businessDaysBetween(new Date(2025, 3, 18), new Date(2025, 3, 21), [
        new Date(2025, 3, 19),
      ]),
    ).toBe(1);
    expect(
      businessDaysBetween(new Date(2025, 3, 21), new Date(2025, 3, 25), [
        new Date(2025, 3, 21),
      ]),
    ).toBe(4);
    expect(
      businessDaysBetween(new Date(2025, 3, 21), new Date(2025, 3, 25), [
        new Date(2025, 3, 25),
      ]),
    ).toBe(3);
    expect(
      businessDaysBetween(new Date(2025, 3, 21), new Date(2025, 3, 25), [
        new Date(2025, 3, 20),
        new Date(2025, 3, 26),
      ]),
    ).toBe(4);
  });

  it("subtracts weekday holidays on a backward range", () => {
    expect(
      businessDaysBetween(new Date(2025, 3, 25), new Date(2025, 3, 21), [
        new Date(2025, 3, 23),
      ]),
    ).toBe(-3);
    expect(
      businessDaysBetween(new Date(2025, 3, 25), new Date(2025, 3, 21), [
        new Date(2025, 3, 21),
        new Date(2025, 3, 25),
      ]),
    ).toBe(-3);
    expect(
      businessDaysBetween(new Date(2025, 3, 20), new Date(2025, 3, 19), [
        new Date(2025, 3, 19),
      ]),
    ).toBe(0);
  });
});

describe("businessDaysBetween in other time zones", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("does not count a day that the local calendar skipped", () => {
    vi.stubEnv("TZ", "Pacific/Apia");
    // Friday, December 30, 2011 did not exist in Samoa.
    const thursday = new Date(2011, 11, 29, 10);
    const saturday = new Date(2011, 11, 31, 10);
    const monday = new Date(2012, 0, 2, 10);
    expect(businessDaysBetween(thursday, saturday)).toBe(0);
    expect(businessDaysBetween(saturday, thursday)).toBe(-1);
    expect(businessDaysBetween(thursday, monday)).toBe(1);
    expect(businessDaysBetween(monday, thursday)).toBe(-1);
    expect(businessDaysBetween(saturday, monday)).toBe(1);
    expect(businessDaysBetween(monday, saturday)).toBe(0);
    expect(businessDaysBetween(thursday, monday, [monday])).toBe(0);
    expect(businessDaysBetween(saturday, thursday, [thursday])).toBe(0);
    expect(
      businessDaysBetween(new Date(2011, 11, 23), new Date(2012, 0, 13)),
    ).toBe(14);
  });

  it("counts the day after a skipped day once", () => {
    vi.stubEnv("TZ", "Asia/Manila");
    // Tuesday, December 31, 1844 did not exist in the Philippines.
    const monday = new Date(1844, 11, 30);
    const wednesday = new Date(1845, 0, 1);
    expect(businessDaysBetween(monday, wednesday)).toBe(1);
    expect(businessDaysBetween(wednesday, monday)).toBe(-1);
    expect(businessDaysBetween(new Date(1845, 0, 2), monday)).toBe(-2);
  });

  it("is the inverse of addBusinessDays around a skipped day", () => {
    vi.stubEnv("TZ", "Pacific/Apia");
    const holidays = [new Date(2012, 0, 3), new Date(2011, 11, 27)];
    for (let day = 20; day < 45; day++) {
      const start = new Date(2011, 11, day, 10);
      for (let amount = -12; amount <= 12; amount++) {
        const end = addBusinessDays(start, amount, holidays);
        expect(businessDaysBetween(start, end, holidays)).toBe(amount);
      }
    }
  });

  it("counts a full week across a clock change", () => {
    vi.stubEnv("TZ", "America/New_York");
    const before = new Date(2025, 2, 7);
    const after = new Date(2025, 2, 14);
    expect(businessDaysBetween(before, after)).toBe(5);
    expect(businessDaysBetween(after, before)).toBe(-5);
  });

  it("compares years before 100 by the calendar", () => {
    const start = new Date(2000, 0, 3);
    start.setFullYear(50, 0, 3);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    expect(businessDaysBetween(start, end)).toBe(5);
  });

  it("returns NaN for an Invalid Date", () => {
    const invalid = new Date(Number.NaN);
    expect(businessDaysBetween(invalid, new Date(2025, 0, 1))).toBeNaN();
  });
});
