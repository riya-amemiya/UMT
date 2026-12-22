import { getDay } from "@/Date/getDay";

describe("getDay", () => {
  it("should return Sunday in different languages", () => {
    expect(getDay(0, "en")).toBe("Sun");
    expect(getDay(0, "ja")).toBe("日");
    expect(getDay(0, "ko")).toBe("일");
    expect(getDay(0, "de")).toBe("So");
    expect(getDay(0, "fr")).toBe("Dim");
  });

  it("should return weekdays in different languages", () => {
    // Test Wednesday (3) in different languages
    expect(getDay(3, "en")).toBe("Wed");
    expect(getDay(3, "ja")).toBe("水");
    expect(getDay(3, "ko")).toBe("수");
    expect(getDay(3, "de")).toBe("Mi");
    expect(getDay(3, "fr")).toBe("Mer");
  });

  it("should return Saturday in different languages", () => {
    expect(getDay(6, "en")).toBe("Sat");
    expect(getDay(6, "ja")).toBe("土");
    expect(getDay(6, "ko")).toBe("토");
    expect(getDay(6, "de")).toBe("Sa");
    expect(getDay(6, "fr")).toBe("Sam");
  });

  it("should use Japanese as default language", () => {
    expect(getDay(0)).toBe("日");
    expect(getDay(1)).toBe("月");
    expect(getDay(2)).toBe("火");
    expect(getDay(3)).toBe("水");
    expect(getDay(4)).toBe("木");
    expect(getDay(5)).toBe("金");
    expect(getDay(6)).toBe("土");
  });

  it("should return Sunday for invalid day numbers", () => {
    expect(getDay(-1)).toBe("日");
    expect(getDay(7)).toBe("日");
    expect(getDay(100)).toBe("日");
  });

  it("should return every weekday in every language", () => {
    const days = [0, 1, 2, 3, 4, 5, 6];
    expect(days.map((day) => getDay(day, "de"))).toEqual([
      "So",
      "Mo",
      "Di",
      "Mi",
      "Do",
      "Fr",
      "Sa",
    ]);
    expect(days.map((day) => getDay(day, "ko"))).toEqual([
      "일",
      "월",
      "화",
      "수",
      "목",
      "금",
      "토",
    ]);
    expect(days.map((day) => getDay(day, "en"))).toEqual([
      "Sun",
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
    ]);
    expect(days.map((day) => getDay(day, "ja"))).toEqual([
      "日",
      "月",
      "火",
      "水",
      "木",
      "金",
      "土",
    ]);
    expect(days.map((day) => getDay(day, "fr"))).toEqual([
      "Dim",
      "Lun",
      "Mar",
      "Mer",
      "Jeu",
      "Ven",
      "Sam",
    ]);
  });
});
