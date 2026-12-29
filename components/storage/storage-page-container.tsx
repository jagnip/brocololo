import { ensureSelfFamilyMember } from "@/lib/db/family-members";
import { listStoredMealLots } from "@/lib/db/storage";
import { requireUser } from "@/lib/auth/session";
import { listPlannedStorageMeals } from "@/lib/db/rolling-meals";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { prisma } from "@/lib/db/index";
import { getRecipeDisplayImageUrl } from "@/lib/recipes/image";
import { ROUTES } from "@/lib/constants";
import { RollingMealsLedger } from "./rolling-meals-ledger";
import { buildItems, type UnitPlan } from "./rolling-meals-data";

export async function StoragePageContainer() {
  const { id: userId } = await requireUser();
  const [lots, familyMembers, rollingMeals] = await Promise.all([
    listStoredMealLots(userId),
    ensureSelfFamilyMember(userId),
    listPlannedStorageMeals(userId).catch((error: unknown) => {
      if (error instanceof Error && (error.message === "ROLLING_MIGRATION_REQUIRED" || ("code" in error && error.code === "ROLLING_MIGRATION_REQUIRED"))) return null;
      throw error;
    }),
  ]);
  const rows = rollingMeals ? [...rollingMeals.latest, ...rollingMeals.earlier, ...rollingMeals.unscheduled] : [];
  const recipeIds = [...new Set([...lots.map((lot) => lot.recipe.id), ...rows.flatMap((row) => row.kind === "recipe" ? [row.recipeId] : [])])];
  const unitIds = rows.flatMap((row) => row.unitIds);
  const [recipes, units] = await Promise.all([
    prisma.recipe.findMany({ where: { userId, id: { in: recipeIds } }, select: { id: true, slug: true, images: { select: { url: true, isCover: true } } } }),
    prisma.rollingMealUnit.findMany({ where: { id: { in: unitIds }, entry: { userId } },
      select: { id: true, currentPlanId: true, placementId: true, sourcePlanId: true, sourcePlacementId: true } }),
  ]);
  const slotKeys = units.flatMap((unit) => [
    unit.currentPlanId && unit.placementId ? { planId: unit.currentPlanId, placementId: unit.placementId } : null,
    unit.sourcePlanId && unit.sourcePlacementId ? { planId: unit.sourcePlanId, placementId: unit.sourcePlacementId } : null,
  ].filter((key): key is { planId: string; placementId: string } => key !== null));
  const planIds = [...new Set(units.flatMap((unit) => unit.currentPlanId ?? unit.sourcePlanId ?? []))];
  const [slots, plans] = await Promise.all([
    slotKeys.length ? prisma.planSlot.findMany({ where: { plan: { userId }, OR: slotKeys },
      select: { planId: true, placementId: true, audienceMembers: { where: { familyMember: { userId } }, select: { familyMember: { select: { id: true, name: true, sortOrder: true } } } } } }) : [],
    planIds.length ? prisma.plan.findMany({ where: { userId, id: { in: planIds } }, select: { id: true, startDate: true, endDate: true } }) : [],
  ]);
  const slotAudience = new Map(slots.map((slot) => [JSON.stringify([slot.planId, slot.placementId]), slot.audienceMembers
    .map(({ familyMember }) => familyMember).sort((a, b) => a.sortOrder - b.sortOrder).map(({ id, name }) => ({ id, name }))]));
  const planById = new Map(plans.map((plan) => [plan.id, plan]));
  const unitPlan: UnitPlan = {};
  const unitAudience: Record<string, { id: string; name: string }[]> = {};
  for (const unit of units) {
    const plan = planById.get(unit.currentPlanId ?? unit.sourcePlanId ?? "");
    if (plan) unitPlan[unit.id] = { ...plan, placed: unit.currentPlanId !== null };
    const current = unit.currentPlanId && unit.placementId ? slotAudience.get(JSON.stringify([unit.currentPlanId, unit.placementId])) : undefined;
    const source = unit.sourcePlanId && unit.sourcePlacementId ? slotAudience.get(JSON.stringify([unit.sourcePlanId, unit.sourcePlacementId])) : undefined;
    unitAudience[unit.id] = unit.currentPlanId ? current ?? [] : source ?? [];
  }
  const recipeInfo = Object.fromEntries(recipes.map((recipe) => [recipe.id, { href: ROUTES.recipe(recipe.slug), imageUrl: getRecipeDisplayImageUrl(recipe.images) }]));
  const items = buildItems(lots, rollingMeals ?? { latestPlan: null, latest: [], earlier: [], unscheduled: [] }, unitPlan);
  return (
    <div className="space-y-block">
      <RollingMealsLedger items={items} recipeInfo={recipeInfo} unitAudience={unitAudience} household={familyMembers.map(({ id, name }) => ({ id, name }))} familyMembers={familyMembers} />
      {rollingMeals === null ? (
        <Alert>
          <AlertTitle>Rolling meals need migration</AlertTitle>
          <AlertDescription>Your planned meals are unavailable until they have been reviewed and migrated. Contact support, then reload this page.</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
