import { describe, expect, it } from "vitest";
import { formatShareDateRange } from "./format-share-date-range";

const day = (key: string) => new Date(`${key}T00:00:00.000Z`);

describe("formatShareDateRange", () => {
  it("collapses a range inside one month", () => {
    expect(formatShareDateRange(day("2027-12-12"), day("2027-12-18"))).toBe("12–18 Dec");
  });

  it("names both months when the range crosses a month", () => {
    expect(formatShareDateRange(day("2027-11-28"), day("2027-12-03"))).toBe("28 Nov–3 Dec");
  });

  it("adds the years when the range crosses a year", () => {
    expect(formatShareDateRange(day("2027-12-28"), day("2028-01-03"))).toBe("28 Dec 2027–3 Jan 2028");
  });

  it("shows a single day once", () => {
    expect(formatShareDateRange(day("2027-12-12"), day("2027-12-12"))).toBe("12 Dec");
  });

  it("keeps the stored day whatever the server's time zone is", () => {
    // Plan days are UTC midnights; a local-time formatter would read this as the 11th west of UTC.
    expect(formatShareDateRange(day("2027-12-12"), day("2027-12-18"))).toBe("12–18 Dec");
  });
});
