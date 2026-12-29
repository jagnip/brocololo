import { describe, expect, it } from "vitest";
import { buildItems } from "./rolling-meals-data";
import type { StoredMealLotRow } from "@/lib/db/storage";
import type { PlannedStorageMeals } from "@/lib/db/rolling-meals";

describe("buildItems", () => {
  it("keeps cooked lots separate and splits planned units by plan in date order", () => {
    const lots: StoredMealLotRow[] = ["one", "two"].map((id) => ({
      id, count: 1, version: 1, cookedAt: new Date("2026-01-02"), audience: [], sourcePlan: null,
      recipe: { id: "recipe", name: "Dinner", slug: "dinner", archivedAt: null, excludeFromPlanner: false },
    }));
    const planned: PlannedStorageMeals = { latestPlan: null, latest: [], unscheduled: [], earlier: [{
      id: "entry", version: 3, count: 2, unassignedCount: 0, unitIds: ["a", "b"], kind: "recipe", recipeId: "recipe", name: "Dinner",
    }] };
    const items = buildItems(lots, planned, {
      a: { id: "old", startDate: new Date("2026-01-01"), endDate: new Date("2026-01-07"), placed: true },
      b: { id: "new", startDate: new Date("2026-01-03"), endDate: new Date("2026-01-09"), placed: true },
    });
    expect(items.map((item) => item.key)).toEqual(["earlier:entry:new", "cooked:one", "cooked:two", "earlier:entry:old"]);
    expect(items.filter((item) => item.kind === "planned").map((item) => item.row.count)).toEqual([1, 1]);
  });

  it("does not offer entry-wide adjustment on a subset split by source plan", () => {
    const planned: PlannedStorageMeals = { latestPlan: null, latest: [], earlier: [], unscheduled: [{
      id: "entry", version: 1, count: 2, unassignedCount: 2, unitIds: ["a", "b"], kind: "recipe", recipeId: "recipe", name: "Dinner",
    }] };
    const items = buildItems([], planned, {
      a: { id: "one", startDate: new Date("2026-01-01"), endDate: new Date("2026-01-07"), placed: false },
      b: { id: "two", startDate: new Date("2026-01-08"), endDate: new Date("2026-01-14"), placed: false },
    });
    expect(items.map((item) => item.kind === "planned" && item.row.unassignedCount)).toEqual([0, 0]);
  });
});
