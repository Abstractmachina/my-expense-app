import dateFormat from "dateformat";

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * Turns a date into the local calendar day used as storage key.
 *
 * @param date - Any moment of the day.
 * @returns The day as "yyyy-mm-dd".
 */
export function toDateKey(date: Date): string {
  return dateFormat(date, "yyyy-mm-dd");
}

/**
 * Turns a day key back into a date.
 *
 * @param dateKey - The day as "yyyy-mm-dd".
 * @returns Local midnight of that day.
 */
export function fromDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Moves a day key by a number of days.
 *
 * @param dateKey - The day as "yyyy-mm-dd".
 * @param days - Days to add; negative goes back.
 * @returns The new day as "yyyy-mm-dd".
 */
export function addDays(dateKey: string, days: number): string {
  const date = fromDateKey(dateKey);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

/**
 * Counts the days between two day keys.
 *
 * @param from - The first day as "yyyy-mm-dd".
 * @param to - The second day as "yyyy-mm-dd".
 * @returns The number of days, negative if `to` is earlier.
 */
export function daysBetween(from: string, to: string): number {
  // In UTC every day has 24 hours, so the clock change does not matter.
  return (Date.parse(to) - Date.parse(from)) / 86_400_000;
}

/**
 * Finds a day's place in a week that starts on Monday.
 *
 * @param dateKey - The day as "yyyy-mm-dd".
 * @returns 0 for Monday up to 6 for Sunday.
 */
export function getWeekdayIndex(dateKey: string): number {
  return (fromDateKey(dateKey).getDay() + 6) % 7;
}

/**
 * Lists the days of the week, Monday to Sunday, that holds a day.
 *
 * @param dateKey - Any day of the week, as "yyyy-mm-dd".
 * @returns Seven day keys.
 */
export function getWeekDays(dateKey: string): string[] {
  const daysSinceMonday = getWeekdayIndex(dateKey);
  return Array.from({ length: 7 }, (_, i) => addDays(dateKey, i - daysSinceMonday));
}

/**
 * Lists all days of the month that holds a day.
 *
 * @param dateKey - Any day of the month, as "yyyy-mm-dd".
 * @returns The day keys, first to last.
 */
export function getMonthDays(dateKey: string): string[] {
  const date = fromDateKey(dateKey);
  const length = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return Array.from({ length }, (_, i) => toDateKey(new Date(date.getFullYear(), date.getMonth(), i + 1)));
}

/**
 * Moves to another month.
 *
 * @param dateKey - Any day of the month, as "yyyy-mm-dd".
 * @param months - Months to add; negative goes back.
 * @returns The first day of the new month, so that a 31st never skips a shorter month.
 */
export function addMonths(dateKey: string, months: number): string {
  const date = fromDateKey(dateKey);
  return toDateKey(new Date(date.getFullYear(), date.getMonth() + months, 1));
}

/**
 * Titles a month for the month picker.
 *
 * @param dateKey - Any day of the month, as "yyyy-mm-dd".
 * @returns E.g. "December 2026".
 */
export function formatMonthTitle(dateKey: string): string {
  return dateFormat(fromDateKey(dateKey), "mmmm yyyy");
}

/**
 * Titles a day for the day picker.
 *
 * @param dateKey - The day to title.
 * @param todayKey - Today's day key.
 * @returns E.g. "Today, Tue 22 Dec" or "Sun 20 Dec".
 */
export function formatDayTitle(dateKey: string, todayKey: string): string {
  const title = dateFormat(fromDateKey(dateKey), "ddd d mmm");
  if (dateKey === todayKey) return `Today, ${title}`;
  if (dateKey === addDays(todayKey, -1)) return `Yesterday, ${title}`;
  return title;
}

/**
 * Titles a week for the week picker.
 *
 * @param weekDays - The seven day keys of the week.
 * @param todayKey - Today's day key.
 * @returns E.g. "This week, 21 to 27 Dec" or "28 Sep to 4 Oct".
 */
export function formatWeekTitle(weekDays: string[], todayKey: string): string {
  const first = fromDateKey(weekDays[0]);
  const last = fromDateKey(weekDays[6]);
  const sameMonth = first.getMonth() === last.getMonth();
  const range = `${dateFormat(first, sameMonth ? "d" : "d mmm")} to ${dateFormat(last, "d mmm")}`;
  if (weekDays.includes(todayKey)) return `This week, ${range}`;
  if (weekDays.includes(addDays(todayKey, -7))) return `Last week, ${range}`;
  return range;
}
