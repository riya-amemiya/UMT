import { addBusinessDays } from "@/Date/addBusinessDays";
import { businessDaysBetween } from "@/Date/businessDaysBetween";

describe("addBusinessDays", () => {
  it("adds one business day from Friday to Monday", () => {
    const friday = new Date(2025, 3, 18, 9, 30);
    const result = addBusinessDays(friday, 1);
    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(3);
    expect(result.getDate()).toBe(21);
    expect(result.getHours()).toBe(9);
    expect(result.getMinutes()).toBe(30);
  });

  it("adds one business day from Saturday to Monday", () => {
    const result = addBusinessDays(new Date(2025, 3, 19), 1);
    expect(result.getDate()).toBe(21);
  });

  it("subtracts one business day from Monday to Friday", () => {
    const result = addBusinessDays(new Date(2025, 3, 21), -1);
    expect(result.getDate()).toBe(18);
  });

  it("returns a clone when amount is 0", () => {
    const saturday = new Date(2025, 3, 19, 12, 0);
    const result = addBusinessDays(saturday, 0);
    expect(result.getTime()).toBe(saturday.getTime());
    expect(result).not.toBe(saturday);
  });

  it("skips holidays when walking forward", () => {
    const monday = new Date(2025, 3, 21);
    const holidays = [new Date(2025, 3, 22)];
    const result = addBusinessDays(monday, 1, holidays);
    expect(result.getDate()).toBe(23);
  });

  it("skips holidays when walking backward", () => {
    const wednesday = new Date(2025, 3, 23);
    const holidays = [new Date(2025, 3, 22)];
    const result = addBusinessDays(wednesday, -1, holidays);
    expect(result.getDate()).toBe(21);
  });

  it("does not mutate the input date", () => {
    const friday = new Date(2025, 3, 18);
    const original = friday.getTime();
    addBusinessDays(friday, 1);
    expect(friday.getTime()).toBe(original);
  });

  it("adds full weeks of weekdays in a single jump", () => {
    const friday = new Date(2025, 3, 18, 9, 30);
    const plusFive = addBusinessDays(friday, 5);
    expect(plusFive.getFullYear()).toBe(2025);
    expect(plusFive.getMonth()).toBe(3);
    expect(plusFive.getDate()).toBe(25);
    expect(plusFive.getHours()).toBe(9);
    expect(plusFive.getMinutes()).toBe(30);

    expect(addBusinessDays(new Date(2025, 3, 19), 5).getDate()).toBe(25);
    expect(addBusinessDays(new Date(2025, 3, 20), 5).getDate()).toBe(25);
    expect(addBusinessDays(new Date(2025, 3, 21), 5).getDate()).toBe(28);
    expect(addBusinessDays(new Date(2025, 3, 19), -5).getDate()).toBe(14);
    expect(addBusinessDays(new Date(2025, 3, 20), -5).getDate()).toBe(14);
    expect(addBusinessDays(new Date(2025, 3, 21), -5).getDate()).toBe(14);
  });

  it("adds a year of weekdays without walking each day", () => {
    const start = new Date(2025, 3, 18, 9, 30);
    const inOneYear = addBusinessDays(start, 260);
    expect(inOneYear.getFullYear()).toBe(2026);
    expect(inOneYear.getMonth()).toBe(3);
    expect(inOneYear.getDate()).toBe(17);
    expect(inOneYear.getHours()).toBe(9);
    expect(businessDaysBetween(start, inOneYear)).toBe(260);

    const inTenYears = addBusinessDays(start, 2608);
    expect(inTenYears.getFullYear()).toBe(2035);
    expect(inTenYears.getMonth()).toBe(3);
    expect(inTenYears.getDate()).toBe(18);
    expect(businessDaysBetween(start, inTenYears)).toBe(2608);

    const holidays = [new Date(2025, 4, 5), new Date(2025, 11, 25)];
    const withHolidays = addBusinessDays(start, 258, holidays);
    expect(businessDaysBetween(start, withHolidays, holidays)).toBe(258);
  });

  it("extends past weekday holidays after the week jump", () => {
    const monday = new Date(2025, 3, 21);
    const holidays = [new Date(2025, 3, 23), new Date(2025, 3, 23, 15)];
    const result = addBusinessDays(monday, 5, holidays);
    expect(result.getDate()).toBe(29);
  });

  it("ignores weekend holidays and holidays outside the walked range", () => {
    expect(
      addBusinessDays(new Date(2025, 3, 18), 5, [
        new Date(2025, 3, 19),
      ]).getDate(),
    ).toBe(25);
    expect(
      addBusinessDays(new Date(2025, 3, 21), 5, [
        new Date(2025, 3, 21),
      ]).getDate(),
    ).toBe(28);
    expect(
      addBusinessDays(new Date(2025, 3, 21), 4, [
        new Date(2025, 3, 26),
      ]).getDate(),
    ).toBe(25);
    expect(
      addBusinessDays(new Date(2025, 3, 18), 5, [
        new Date(2025, 3, 29),
      ]).getDate(),
    ).toBe(25);
  });

  it("skips weekday holidays on a backward week jump", () => {
    const result = addBusinessDays(new Date(2025, 3, 28), -5, [
      new Date(2025, 3, 23),
    ]);
    expect(result.getDate()).toBe(18);
  });

  it("extends past a holiday on the day it lands on", () => {
    const monday = new Date(2025, 3, 21);
    const nextMonday = new Date(2025, 3, 28);
    expect(addBusinessDays(monday, 5, [nextMonday]).getDate()).toBe(29);
    expect(addBusinessDays(nextMonday, -5, [monday]).getDate()).toBe(18);
  });

  it("stays within the week for four days from Monday", () => {
    expect(addBusinessDays(new Date(2025, 3, 21), 4).getDate()).toBe(25);
  });

  it("returns an Invalid Date for a NaN amount", () => {
    const date = new Date(2025, 3, 21);
    expect(addBusinessDays(date, Number.NaN).getTime()).toBeNaN();
    expect(
      addBusinessDays(date, Number.NaN, [new Date(2000, 0, 3)]).getTime(),
    ).toBeNaN();
  });

  it("moves the date once when no holiday is given", () => {
    const setDate = vi.spyOn(Date.prototype, "setDate");
    try {
      addBusinessDays(new Date(2025, 3, 18), 2608);
      expect(setDate).toHaveBeenCalledTimes(1);
    } finally {
      setDate.mockRestore();
    }
  });
});

describe("addBusinessDays in other time zones", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  type DateParts = [number, number, number, number, number];
  const weekends: [string, DateParts, DateParts][] = [
    ["America/New_York", [2025, 2, 7, 2, 30], [2025, 2, 10, 2, 30]],
    ["Australia/Lord_Howe", [2025, 9, 3, 2, 10], [2025, 9, 6, 2, 10]],
    ["Asia/Tokyo", [2025, 2, 7, 2, 30], [2025, 2, 10, 2, 30]],
    ["UTC", [2025, 2, 7, 2, 30], [2025, 2, 10, 2, 30]],
  ];

  it.each(weekends)(
    "keeps the time of day over a weekend in %s",
    (zone, friday, monday) => {
      vi.stubEnv("TZ", zone);
      const holiday = new Date(monday[0], monday[1], monday[2] + 1);
      const tuesday = new Date(...monday);
      tuesday.setDate(monday[2] + 1);
      const wednesday = new Date(...monday);
      wednesday.setDate(monday[2] + 2);

      expect(addBusinessDays(new Date(...friday), 1)).toEqual(
        new Date(...monday),
      );
      expect(addBusinessDays(new Date(...monday), -1)).toEqual(
        new Date(...friday),
      );
      expect(addBusinessDays(new Date(...friday), 2)).toEqual(tuesday);
      expect(addBusinessDays(new Date(...friday), 2, [holiday])).toEqual(
        wednesday,
      );
    },
  );

  it("keeps the time of day when a holiday falls on the day of the change", () => {
    vi.stubEnv("TZ", "Africa/Cairo");
    // Clocks went from 00:00 to 01:00 on Friday, April 25, 2025.
    expect(
      addBusinessDays(new Date(2025, 3, 24, 0, 30), 1, [new Date(2025, 3, 25)]),
    ).toEqual(new Date(2025, 3, 28, 0, 30));
  });

  it("returns the same instant for 0 in a repeated hour", () => {
    vi.stubEnv("TZ", "America/New_York");
    const date = new Date("2025-11-02T06:30:00Z");
    expect(addBusinessDays(date, 0)).toEqual(date);
  });

  it("does not count a day that the local calendar skipped", () => {
    vi.stubEnv("TZ", "Pacific/Apia");
    // Friday, December 30, 2011 did not exist in Samoa.
    const thursday = new Date(2011, 11, 29, 10);
    const monday = new Date(2012, 0, 2, 10);
    expect(addBusinessDays(monday, -1)).toEqual(thursday);
    expect(addBusinessDays(thursday, 1)).toEqual(monday);
    expect(addBusinessDays(new Date(2012, 0, 10, 10), -10)).toEqual(
      new Date(2011, 11, 26, 10),
    );
    expect(addBusinessDays(new Date(2011, 11, 26, 10), 10)).toEqual(
      new Date(2012, 0, 10, 10),
    );
    expect(addBusinessDays(new Date(2012, 0, 3, 10), -1, [monday])).toEqual(
      thursday,
    );
    expect(addBusinessDays(new Date(2012, 0, 4, 10), -2, [monday])).toEqual(
      thursday,
    );
  });

  it("counts the day after a skipped day once", () => {
    vi.stubEnv("TZ", "Asia/Manila");
    // Tuesday, December 31, 1844 did not exist in the Philippines.
    const monday = new Date(1844, 11, 30, 10);
    const thursday = new Date(1845, 0, 2, 10);
    expect(addBusinessDays(thursday, -2)).toEqual(monday);
    expect(addBusinessDays(monday, 2)).toEqual(thursday);
  });
});
