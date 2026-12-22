import { format } from "@/Date/format";
import { getTimezoneOffsetString } from "@/Date/getTimezoneOffsetString";
import { parseDate } from "@/Date/parseDate";

describe("format", () => {
  it("should format date correctly", () => {
    const date = new Date(2023, 5, 10, 15, 30, 45, 123);
    expect(format(date, "YYYY-MM-DD")).toBe("2023-06-10");
    expect(format(date, "YYYY/MM/DD HH:mm:ss")).toBe("2023/06/10 15:30:45");
    expect(format(date, "YYYY-MM-DD HH:mm:ss.SSS")).toBe(
      "2023-06-10 15:30:45.123",
    );

    expect(format(date, "YYYY-MM-DD HH:mm:ss.SSS Z")).toBe(
      `2023-06-10 15:30:45.123 ${getTimezoneOffsetString(date)}`,
    );
    expect(format(date, "YYYY-MM-DD HH:mm:ss.SSS ZZ")).toBe(
      `2023-06-10 15:30:45.123 ${getTimezoneOffsetString(date).replace(
        ":",
        "",
      )}`,
    );
  });

  it("should use default format if format string is not provided", () => {
    const date = new Date(2023, 5, 10, 15, 30, 45, 123);
    expect(format(date)).toBe(
      `2023-06-10T15:30:45${getTimezoneOffsetString(date)}`,
    );
  });

  it("should handle escaped characters", () => {
    const date = new Date(2023, 5, 10, 15, 30, 45, 123);
    expect(format(date, "[Year:] YYYY [Month:] MM [Day:] DD")).toBe(
      "Year: 2023 Month: 06 Day: 10",
    );
  });

  it("should handle different formats", () => {
    const date = new Date(2023, 5, 10, 15, 30, 45, 123);
    expect(format(date, "YY-M-D")).toBe("23-6-10");
    expect(format(date, "hh:mm:ss A")).toBe("03:30:45 PM");
    expect(format(date, "h:m:s a")).toBe("3:30:45 pm");
  });

  it("should handle day of week format", () => {
    const date = new Date(2023, 5, 10); // June 10, 2023 was a Saturday
    expect(format(date, "d")).toBe("6");
    expect(format(date, "YYYY-MM-DD (d)")).toBe("2023-06-10 (6)");
  });

  it("should handle morning hours correctly", () => {
    const date = new Date(2023, 5, 10, 9, 5, 8, 4);
    expect(format(date, "HH:mm:ss")).toBe("09:05:08");
    expect(format(date, "H:m:s")).toBe("9:5:8");
    expect(format(date, "hh:mm A")).toBe("09:05 AM");
    expect(format(date, "h:mm a")).toBe("9:05 am");
  });

  it("should pad every field and call noon PM and midnight AM", () => {
    const pattern = "DD HH hh h mm ss SSS A";
    expect(format(new Date(2023, 0, 5, 12, 1, 2, 4), pattern)).toBe(
      "05 12 12 12 01 02 004 PM",
    );
    expect(format(new Date(2023, 0, 5, 0, 1, 2, 4), pattern)).toBe(
      "05 00 12 12 01 02 004 AM",
    );
  });

  it("should handle invalid date", () => {
    // @ts-expect-error Testing invalid input
    expect(() => format("not a date")).toThrow("Invalid Date in format");
    // @ts-expect-error Testing invalid input
    expect(() => format(null)).toThrow("Invalid Date in format");
  });

  it("should pad and shorten years that do not have four digits", () => {
    const date = new Date(2023, 5, 10);
    date.setFullYear(999);
    expect(format(date, "YYYY YY")).toBe("0999 99");
    date.setFullYear(12_345);
    expect(format(date, "YYYY YY")).toBe("12345 45");
    date.setFullYear(5);
    expect(format(date, "YYYY YY")).toBe("0005 05");
    date.setFullYear(0);
    expect(format(date, "YYYY YY")).toBe("0000 00");
  });

  it("should put the sign of a year before 0 in front of the padded digits", () => {
    const date = new Date(2023, 5, 10);
    date.setFullYear(-5);
    expect(format(date, "YYYY YY")).toBe("-0005 05");
    date.setFullYear(-1234);
    expect(format(date, "YYYY YY")).toBe("-1234 34");
    date.setFullYear(-12_345);
    expect(format(date, "YYYY YY")).toBe("-12345 45");
  });

  it("should write early years so that parseDate can read them", () => {
    const date = new Date(2023, 5, 10);
    date.setFullYear(5);
    expect(parseDate(format(date, "YYYY-MM-DD"), "YYYY-MM-DD")).toEqual(date);
    expect(parseDate(format(date, "YY-MM-DD"), "YY-MM-DD")).toEqual(
      new Date(2005, 5, 10),
    );
  });

  it("should split longer runs of a letter like parseDate", () => {
    const monday = new Date(2025, 3, 21, 9, 5, 7, 45);
    expect(format(monday, "dd")).toBe("11");
    expect(format(monday, "Y")).toBe("Y");
    expect(format(monday, "YYY")).toBe("25Y");
    expect(format(monday, "YYYYY")).toBe("2025Y");
    expect(format(monday, "MMM DDD HHH")).toBe("044 2121 099");
    for (const pattern of ["YYYYY-MMM-DDD", "YYY-MM-DD d", "YYYY-MM-DD ddd"]) {
      expect(parseDate(format(monday, pattern), pattern)).toEqual(
        new Date(2025, 3, 21),
      );
    }
  });

  it("should start escaped text at the last opening bracket, like parseDate", () => {
    expect(format(new Date(2025, 3, 21), "[D[D]")).toBe("[21D");
  });
});
