import { describe, expect, it } from "vitest";
import {
  addDays,
  dayParts,
  dayToUtc,
  daysBetween,
  formatDay,
  formatDayWithWeekday,
  formatLongDay,
  formatMinutes,
  formatTime,
  isDay,
  relativeDay,
  weekLabel,
  weekRange,
  weekdayOf,
} from "../../public/js/lib/dates.js";

describe("dates", () => {
  it("recognises only YYYY-MM-DD days", () => {
    expect(isDay("2026-11-30")).toBe(true);
    expect(isDay("2026-11-31")).toBe(true); // shape only; the API validates real dates
    expect(isDay("30-11-2026")).toBe(false);
    expect(isDay(20261130)).toBe(false);
    expect(isDay(null)).toBe(false);
  });

  it("splits days without touching a time zone", () => {
    expect(dayParts("2026-01-02")).toEqual({ year: 2026, month: 1, date: 2 });
    expect(dayToUtc("2026-01-02")).toBe(Date.UTC(2026, 0, 2));
  });

  it("adds days across month, year and leap boundaries", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(addDays("2026-11-30", 7)).toBe("2026-12-07");
    expect(addDays("2026-11-30", 0)).toBe("2026-11-30");
  });

  it("counts weekdays from Monday", () => {
    expect(weekdayOf("2026-11-30")).toBe(0); // Monday
    expect(weekdayOf("2026-12-06")).toBe(6); // Sunday
    expect(weekdayOf("2026-11-27")).toBe(4); // Friday
  });

  it("counts whole days between two dates", () => {
    expect(daysBetween("2026-11-27", "2026-12-01")).toBe(4);
    expect(daysBetween("2026-12-01", "2026-11-27")).toBe(-4);
    expect(daysBetween("2026-11-27", "2026-11-27")).toBe(0);
  });

  it("formats days for the header, cards and popovers", () => {
    expect(formatDay("2026-12-01")).toBe("1 Dec");
    expect(formatDayWithWeekday("2026-12-01")).toBe("Tue 1 Dec");
    expect(formatLongDay("2026-11-30")).toBe("Monday 30 Nov 2026");
    expect(formatDay("not-a-day")).toBe("");
  });

  it("describes recent days relative to today", () => {
    const today = "2026-11-30";
    expect(relativeDay(today, today)).toBe("Today");
    expect(relativeDay("2026-11-29", today)).toBe("Yesterday");
    expect(relativeDay("2026-12-01", today)).toBe("Tomorrow");
    expect(relativeDay("2026-11-27", today)).toBe("3 days ago");
    expect(relativeDay("2026-12-03", today)).toBe("In 3 days");
    expect(relativeDay("2026-11-10", today)).toBe("Tue 10 Nov");
  });

  it("formats minutes the way the capacity bar reads", () => {
    expect(formatMinutes(0)).toBe("0m");
    expect(formatMinutes(45)).toBe("45m");
    expect(formatMinutes(60)).toBe("1h");
    expect(formatMinutes(90)).toBe("1h 30m");
    expect(formatMinutes(420)).toBe("7h");
    expect(formatMinutes(null)).toBe("0m");
    expect(formatMinutes(-15)).toBe("0m");
  });

  it("prints local wall-clock time for timestamps", () => {
    const iso = new Date(2026, 10, 30, 17, 4).toISOString();
    expect(formatTime(iso)).toBe("17:04");
    expect(formatTime(null)).toBe("");
    expect(formatTime("nonsense")).toBe("");
  });

  it("labels ISO weeks and their day range", () => {
    expect(weekLabel("2026-W48")).toBe("Week 48");
    expect(weekLabel("2026-W05")).toBe("Week 5");
    expect(weekRange("2026-11-30", "2026-12-06")).toBe("30 Nov – 6 Dec");
    expect(weekRange("2026-11-30", "2026-11-30")).toBe("30–30 Nov");
    expect(weekRange("2026-12-28", "2027-01-03")).toBe("28 Dec – 3 Jan");
  });
});
