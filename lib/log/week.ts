const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

export function parseLogDateKey(value: string | undefined): Date | null {
  if (!value || !DATE_KEY.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function toLogDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function getLogWeekStart(date: Date): Date {
  const result = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const mondayOffset = (result.getUTCDay() + 6) % 7;
  result.setUTCDate(result.getUTCDate() - mondayOffset);
  return result;
}

export function getLogWeekDates(anchor: Date): Date[] {
  const start = getLogWeekStart(anchor);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    return date;
  });
}

export function shiftLogWeek(anchor: Date, amount: number): Date {
  const result = getLogWeekStart(anchor);
  result.setUTCDate(result.getUTCDate() + amount * 7);
  return result;
}

/** Longest Summary range the Log will load, to bound the query and the report. */
export const MAX_LOG_SUMMARY_DAYS = 92;

export type LogDateRangeKeys = { start: string; end: string };

/** Last seven days ending on `today` (inclusive): the Summary default. */
export function getDefaultLogSummaryRange(today: Date): LogDateRangeKeys {
  const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const start = new Date(end);
  start.setUTCDate(end.getUTCDate() - 6);
  return { start: toLogDateKey(start), end: toLogDateKey(end) };
}

/** Valid `from`/`to` keys within the size cap, otherwise the last-seven-days default. */
export function resolveLogSummaryRange(
  from: string | undefined,
  to: string | undefined,
  today: Date,
): LogDateRangeKeys {
  const start = parseLogDateKey(from);
  const end = parseLogDateKey(to);
  if (start && end && end >= start) {
    const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
    if (days <= MAX_LOG_SUMMARY_DAYS) return { start: toLogDateKey(start), end: toLogDateKey(end) };
  }
  return getDefaultLogSummaryRange(today);
}

/** Every UTC calendar day from `start` to `end`, inclusive. */
export function getLogRangeDates(range: LogDateRangeKeys): Date[] {
  const start = parseLogDateKey(range.start)!;
  const end = parseLogDateKey(range.end)!;
  const dates: Date[] = [];
  for (const date = new Date(start); date <= end; date.setUTCDate(date.getUTCDate() + 1)) {
    dates.push(new Date(date));
  }
  return dates;
}
