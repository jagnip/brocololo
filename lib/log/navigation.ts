import { MAX_LOG_SUMMARY_DAYS, parseLogDateKey, toLogDateKey } from "@/lib/log/week";

export type LogRangeKeys = { start: string; end: string };

/** Households can't name everyone: fall back to "You" for self and "Family member N" for the rest. */
export function memberDisplayName(
  member: { name: string; isSelf: boolean },
  index: number,
) {
  return member.name.trim() || (member.isSelf ? "You" : `Family member ${index}`);
}

/* ---------- stepping ---------- */

export function addLogDays(dateKey: string, amount: number) {
  const date = parseLogDateKey(dateKey);
  if (!date) return dateKey;
  date.setUTCDate(date.getUTCDate() + amount);
  return toLogDateKey(date);
}

export function logRangeLength({ start, end }: LogRangeKeys) {
  const startDate = parseLogDateKey(start);
  const endDate = parseLogDateKey(end);
  if (!startDate || !endDate) return 1;
  return Math.round((endDate.getTime() - startDate.getTime()) / 86_400_000) + 1;
}

/** Moves a range by its own length, so a 7-day range pages by week and a 30-day range by 30 days. */
export function shiftLogRange(range: LogRangeKeys, direction: -1 | 1): LogRangeKeys {
  const length = logRangeLength(range);
  return {
    start: addLogDays(range.start, direction * length),
    end: addLogDays(range.end, direction * length),
  };
}

export function isLogRangeTooLong(range: LogRangeKeys) {
  return logRangeLength(range) > MAX_LOG_SUMMARY_DAYS;
}

/* ---------- labels (UTC, en-GB like the rest of the Log) ---------- */

const format = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(date);

type DateParts = { weekday: string; day: number; month: string; year: number };

function partsOf(dateKey: string): DateParts | null {
  const date = parseLogDateKey(dateKey);
  if (!date) return null;
  return {
    weekday: format(date, { weekday: "short" }),
    day: date.getUTCDate(),
    month: format(date, { month: "short" }),
    year: date.getUTCFullYear(),
  };
}

const withYear = (year: number, currentYear: number) => (year === currentYear ? "" : ` ${year}`);

/** "Mon 29 Dec", plus the year when it isn't the current one. */
export function formatLogDayLabel(dateKey: string, currentYear: number) {
  const parts = partsOf(dateKey);
  if (!parts) return "";
  return `${parts.weekday} ${parts.day} ${parts.month}${withYear(parts.year, currentYear)}`;
}

/** Full weekday for assistive tech: "Monday 29 December 2025". */
export function formatLogDayLong(dateKey: string) {
  const date = parseLogDateKey(dateKey);
  if (!date) return "";
  return `${format(date, { weekday: "long" })} ${date.getUTCDate()} ${format(date, { month: "long" })} ${date.getUTCFullYear()}`;
}

/**
 * "24 – 30 Dec", "29 Dec – 4 Jan", "30 Dec" (one day). Years appear unless the whole range is in
 * the current year; with `compact` they are dropped, for the narrowest layouts.
 */
export function formatLogRangeLabel(range: LogRangeKeys, currentYear: number, compact = false) {
  const start = partsOf(range.start);
  const end = partsOf(range.end);
  if (!start || !end) return "";
  const sameYear = start.year === end.year;
  const showYear = !compact && !(start.year === currentYear && end.year === currentYear);
  const endYear = showYear ? ` ${end.year}` : "";
  if (range.start === range.end) return `${end.day} ${end.month}${endYear}`;
  if (sameYear && start.month === end.month) return `${start.day} – ${end.day} ${end.month}${endYear}`;
  if (sameYear || !showYear) return `${start.day} ${start.month} – ${end.day} ${end.month}${endYear}`;
  return `${start.day} ${start.month} ${start.year} – ${end.day} ${end.month} ${end.year}`;
}

/* ---------- people search ---------- */

// Letters that don't decompose into base + accent, so Unicode normalisation alone misses them.
const FOLDED_LETTERS: Record<string, string> = { ł: "l", ø: "o", đ: "d", ß: "ss", æ: "ae", œ: "oe", ı: "i" };

/** Lowercase, accent-free text for matching: "Żółkiewski" → "zolkiewski". Works for any script. */
export function foldForSearch(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[łødßæœı]/g, (letter) => FOLDED_LETTERS[letter] ?? letter)
    .replace(/['’]/g, "")
    .replace(/[-_.]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when the query starts any word of the name: "ola" finds "Ola" but not "Bartholomew". */
export function matchesPersonSearch(name: string, query: string) {
  const needle = foldForSearch(query);
  if (!needle) return true;
  return ` ${foldForSearch(name)}`.includes(` ${needle}`);
}
