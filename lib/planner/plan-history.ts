import { formatDateRangeLabel } from "@/lib/format-date-range-label";
import { resolveCurrentPlanFromList, toDateKey } from "@/lib/planner/resolve-current-plan";

export type PlanHistorySource = { id: string; startDate: Date; endDate: Date };

export type PlanHistoryStatus = "current" | "upcoming" | "past";

export type PlanHistoryRow<T extends PlanHistorySource> = {
  plan: T;
  label: string;
  status: PlanHistoryStatus;
};

export type PlanHistoryGroup<T extends PlanHistorySource> = {
  key: string;
  title: string;
  rows: PlanHistoryRow<T>[];
};

const monthFormat = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

/**
 * Groups plans for the All plans / Past lists screens: the current and upcoming plans first
 * (soonest first), then past plans by start month (newest first).
 */
export function groupPlanHistory<T extends PlanHistorySource>(plans: T[], today: Date = new Date()): PlanHistoryGroup<T>[] {
  const currentId = resolveCurrentPlanFromList(plans, today)?.id ?? null;
  const todayKey = toDateKey(today);

  const rows = plans.map<PlanHistoryRow<T>>((plan) => ({
    plan,
    label: formatDateRangeLabel(new Date(plan.startDate), new Date(plan.endDate)),
    status: plan.id === currentId ? "current" : toDateKey(plan.startDate) > todayKey ? "upcoming" : "past",
  }));

  const active = rows
    .filter((row) => row.status !== "past")
    .sort((a, b) => a.plan.startDate.getTime() - b.plan.startDate.getTime());
  const past = rows
    .filter((row) => row.status === "past")
    .sort((a, b) => b.plan.startDate.getTime() - a.plan.startDate.getTime());

  const groups: PlanHistoryGroup<T>[] = [];
  if (active.length > 0) groups.push({ key: "active", title: "Current and upcoming", rows: active });

  for (const row of past) {
    const title = monthFormat.format(row.plan.startDate);
    const last = groups.at(-1);
    if (last && last.key === `month-${title}`) last.rows.push(row);
    else groups.push({ key: `month-${title}`, title, rows: [row] });
  }

  return groups;
}
