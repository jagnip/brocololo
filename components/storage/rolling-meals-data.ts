import type { StoredMealLotRow } from "@/lib/db/storage";
import type { PlannedStorageMeals, PlannedStorageRow } from "@/lib/db/rolling-meals";

export type RecipeInfo = Record<string, { href: string; imageUrl: string | null }>;
export type UnitPlan = Record<string, { id: string; startDate: Date; endDate: Date; placed: boolean }>;
export type PlannedGroup = "latest" | "earlier" | "unscheduled";
export type CookedItem = { kind: "cooked"; key: string; mealKey: string; name: string; lot: StoredMealLotRow };
export type PlannedItem = {
  kind: "planned"; key: string; mealKey: string; name: string; group: PlannedGroup; row: PlannedStorageRow;
  plan: { id: string; startDate: Date; endDate: Date } | null;
};
export type Item = CookedItem | PlannedItem;

export const GROUP_LABEL: Record<PlannedGroup, string> = {
  latest: "Latest plan", earlier: "Earlier plan", unscheduled: "Not in a plan",
};
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
export const formatDay = (date: Date) => shortDate.format(new Date(date));
export const formatRange = (start: Date, end: Date) => `${formatDay(start)} – ${formatDay(end)}`;
export const mealsLabel = (count: number) => `${count} ${count === 1 ? "meal" : "meals"}`;

export function itemImage(item: Item, recipeInfo: RecipeInfo) {
  const recipeId = item.mealKey.startsWith("recipe:") ? item.mealKey.slice(7) : null;
  return { href: recipeId ? recipeInfo[recipeId]?.href ?? null : null, imageUrl: recipeId ? recipeInfo[recipeId]?.imageUrl ?? null : null };
}

export function buildItems(lots: StoredMealLotRow[], planned: PlannedStorageMeals, unitPlan: UnitPlan = {}): Item[] {
  const cooked: Item[] = lots.map((lot) => ({
    kind: "cooked", key: `cooked:${lot.id}`, mealKey: `recipe:${lot.recipe.id}`, name: lot.recipe.name, lot,
  }));
  const plannedItems: Item[] = (["latest", "earlier", "unscheduled"] as const).flatMap((group) =>
    planned[group].flatMap((row) => {
      const byPlan = new Map<string, string[]>();
      for (const unitId of row.unitIds) {
        const planId = unitPlan[unitId]?.id ?? "";
        byPlan.set(planId, [...(byPlan.get(planId) ?? []), unitId]);
      }
      if (byPlan.size === 0) byPlan.set("", []);
      return [...byPlan.entries()].map(([planId, unitIds]) => {
        const info = unitIds.length ? unitPlan[unitIds[0]] : undefined;
        const count = byPlan.size === 1 ? row.count : unitIds.length;
        return {
          kind: "planned" as const, key: `${group}:${row.id}:${planId}`,
          mealKey: row.kind === "recipe" ? `recipe:${row.recipeId}` : `custom:${row.id}`,
          name: row.name, group,
          row: { ...row, count, unitIds, unassignedCount: group === "unscheduled" && byPlan.size === 1 ? row.unassignedCount : 0 },
          plan: info && planId ? { id: info.id, startDate: info.startDate, endDate: info.endDate } : null,
        };
      });
    }),
  );
  const time = (item: Item) => item.kind === "cooked"
    ? new Date(item.lot.cookedAt).getTime()
    : item.plan ? new Date(item.plan.startDate).getTime() : Number.NEGATIVE_INFINITY;
  return [...cooked, ...plannedItems].sort((a, b) => time(b) - time(a) || a.name.localeCompare(b.name));
}
