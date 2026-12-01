/**
 * Pure date helpers.
 *
 * Days are "YYYY-MM-DD" strings in the user's local calendar (section 3.2). Arithmetic goes
 * through Date.UTC so a time zone can never shift a day, and nothing here calls `new Date(day)`,
 * which would parse as UTC midnight and move backwards west of Greenwich.
 */

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WEEKDAYS_LONG = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** @param {unknown} value */
export function isDay(value) {
  return typeof value === "string" && DAY_PATTERN.test(value);
}

/**
 * @param {string} day
 * @returns {{ year: number, month: number, date: number }}
 */
export function dayParts(day) {
  const [year, month, date] = day.split("-").map(Number);
  return { year, month, date };
}

/** @param {string} day milliseconds since the epoch, UTC midnight */
export function dayToUtc(day) {
  const { year, month, date } = dayParts(day);
  return Date.UTC(year, month - 1, date);
}

/** @param {number} value */
function pad(value) {
  return String(value).padStart(2, "0");
}

/**
 * @param {string} day
 * @param {number} count days to add, negative to go back
 */
export function addDays(day, count) {
  const { year, month, date } = dayParts(day);
  const next = new Date(Date.UTC(year, month - 1, date + count));
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`;
}

/** 0 = Monday ... 6 = Sunday, matching the API. @param {string} day */
export function weekdayOf(day) {
  const utcWeekday = new Date(dayToUtc(day)).getUTCDay();
  return (utcWeekday + 6) % 7;
}

/** Positive when `to` is later. @param {string} from @param {string} to */
export function daysBetween(from, to) {
  return Math.round((dayToUtc(to) - dayToUtc(from)) / 86_400_000);
}

/** @param {number} weekday */
export function weekdayName(weekday) {
  return WEEKDAYS[weekday] ?? "";
}

/** @param {number} weekday */
export function weekdayLong(weekday) {
  return WEEKDAYS_LONG[weekday] ?? "";
}

/** "1 Dec" @param {string} day */
export function formatDay(day) {
  if (!isDay(day)) return "";
  const { month, date } = dayParts(day);
  return `${date} ${MONTHS[month - 1]}`;
}

/** "Tue 1 Dec" @param {string} day */
export function formatDayWithWeekday(day) {
  if (!isDay(day)) return "";
  return `${weekdayName(weekdayOf(day))} ${formatDay(day)}`;
}

/** "Tuesday 1 Dec 2026" @param {string} day */
export function formatLongDay(day) {
  if (!isDay(day)) return "";
  const { year } = dayParts(day);
  return `${weekdayLong(weekdayOf(day))} ${formatDay(day)} ${year}`;
}

/**
 * "Today", "Yesterday", "3 days ago", or the date when further away.
 * @param {string} day
 * @param {string} today
 */
export function relativeDay(day, today) {
  if (!isDay(day) || !isDay(today)) return "";
  const past = daysBetween(day, today);
  if (past === 0) return "Today";
  if (past === 1) return "Yesterday";
  if (past === -1) return "Tomorrow";
  if (past > 1 && past < 7) return `${past} days ago`;
  if (past < -1 && past > -7) return `In ${-past} days`;
  return formatDayWithWeekday(day);
}

/** Local wall-clock time for a UTC ISO timestamp. @param {string | null | undefined} iso */
export function formatTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * "45m", "1h", "1h 30m". Zero and non-numbers read as "0m".
 * @param {number | null | undefined} minutes
 */
export function formatMinutes(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest}m`;
  if (rest === 0) return `${hours}h`;
  return `${hours}h ${rest}m`;
}

/** "2026-W48" -> "Week 48". @param {string} week */
export function weekLabel(week) {
  if (typeof week !== "string") return "";
  const [, number] = week.split("-W");
  return number ? `Week ${Number(number)}` : week;
}

/** Inclusive day range for a week starting Monday. @param {string} monday @param {string} sunday */
export function weekRange(monday, sunday) {
  if (!isDay(monday) || !isDay(sunday)) return "";
  const sameMonth = dayParts(monday).month === dayParts(sunday).month;
  return sameMonth
    ? `${dayParts(monday).date}–${dayParts(sunday).date} ${MONTHS[dayParts(sunday).month - 1]}`
    : `${formatDay(monday)} – ${formatDay(sunday)}`;
}
