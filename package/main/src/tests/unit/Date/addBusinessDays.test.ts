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
  });

  it("skips weekday holidays on a backward week jump", () => {
    const result = addBusinessDays(new Date(2025, 3, 28), -5, [
      new Date(2025, 3, 23),
    ]);
    expect(result.getDate()).toBe(18);
  });
});
