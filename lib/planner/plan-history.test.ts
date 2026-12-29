import { describe, expect, it } from "vitest";
import { groupPlanHistory } from "./plan-history";

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const plan = (id: string, start: string, end: string) => ({ id, startDate: day(start), endDate: day(end) });

describe("groupPlanHistory", () => {
  const today = day("2026-12-28");
  // getPlans order: newest created first.
  const plans = [
    plan("next", "2027-01-04", "2027-01-10"),
    plan("current", "2026-12-28", "2027-01-03"),
    plan("dec-21", "2026-12-21", "2026-12-27"),
    plan("dec-14", "2026-12-14", "2026-12-20"),
    plan("nov-23", "2026-11-23", "2026-11-29"),
  ];

  it("pins current and upcoming plans first, soonest first", () => {
    const [active] = groupPlanHistory(plans, today);
    expect(active.title).toBe("Current and upcoming");
    expect(active.rows.map((r) => [r.plan.id, r.status])).toEqual([
      ["current", "current"],
      ["next", "upcoming"],
    ]);
  });

  it("groups past plans by start month, newest first", () => {
    const groups = groupPlanHistory(plans, today).slice(1);
    expect(groups.map((g) => [g.title, g.rows.map((r) => r.plan.id)])).toEqual([
      ["December 2026", ["dec-21", "dec-14"]],
      ["November 2026", ["nov-23"]],
    ]);
  });

  it("labels rows with the shared date-range format", () => {
    const [active] = groupPlanHistory(plans, today);
    expect(active.rows[0].label).toBe("Dec 28 – Jan 3");
  });

  it("returns no groups for no plans", () => {
    expect(groupPlanHistory([], today)).toEqual([]);
  });
});
