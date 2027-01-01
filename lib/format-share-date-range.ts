const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Day-first range for link previews: "12–18 Dec", "28 Nov–3 Dec", "28 Dec 2027–3 Jan 2028".
 * Plan days are UTC midnights, so read them in UTC or the day shifts west of Greenwich.
 */
export function formatShareDateRange(start: Date, end: Date): string {
  const [startDay, startMonth, startYear] = [start.getUTCDate(), start.getUTCMonth(), start.getUTCFullYear()];
  const [endDay, endMonth, endYear] = [end.getUTCDate(), end.getUTCMonth(), end.getUTCFullYear()];

  if (startYear === endYear && startMonth === endMonth) {
    if (startDay === endDay) {
      return `${startDay} ${MONTHS[startMonth]}`;
    }
    return `${startDay}–${endDay} ${MONTHS[startMonth]}`;
  }
  if (startYear === endYear) {
    return `${startDay} ${MONTHS[startMonth]}–${endDay} ${MONTHS[endMonth]}`;
  }
  return `${startDay} ${MONTHS[startMonth]} ${startYear}–${endDay} ${MONTHS[endMonth]} ${endYear}`;
}
