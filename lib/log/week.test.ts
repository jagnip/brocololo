import { describe, expect, it } from "vitest";
import {
  getDefaultLogSummaryRange,
  getLogRangeDates,
  resolveLogSummaryRange,
} from "./week";

const today = new Date("2026-12-25T15:00:00.000Z");

describe("log summary range", () => {
  it("defaults to the last seven days ending today", () => {
    expect(getDefaultLogSummaryRange(today)).toEqual({ start: "2026-12-19", end: "2026-12-25" });
  });

  it("uses a valid chosen range", () => {
    expect(resolveLogSummaryRange("2026-12-01", "2026-12-10", today)).toEqual({
      start: "2026-12-01",
      end: "2026-12-10",
    });
  });

  it.each([
    ["reversed", "2026-12-10", "2026-12-01"],
    ["malformed", "nope", "2026-12-01"],
    ["missing", undefined, undefined],
    ["too long", "2026-01-01", "2026-12-01"],
  ])("falls back to the default for a %s range", (_label, from, to) => {
    expect(resolveLogSummaryRange(from, to, today)).toEqual({ start: "2026-12-19", end: "2026-12-25" });
  });

  it("lists every day inclusively", () => {
    const dates = getLogRangeDates({ start: "2026-12-19", end: "2026-12-25" });
    expect(dates).toHaveLength(7);
    expect(dates[0]!.toISOString()).toBe("2026-12-19T00:00:00.000Z");
    expect(dates[6]!.toISOString()).toBe("2026-12-25T00:00:00.000Z");
  });
});
