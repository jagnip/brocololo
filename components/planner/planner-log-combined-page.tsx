import { notFound } from "next/navigation";
import { getPlanById } from "@/lib/db/planner";
import { getSavedPlanEditorData } from "@/lib/db/saved-plan-editor";
import { getRecipes } from "@/lib/db/recipes";
import { getLogByPlanId } from "@/lib/db/logs";
import { getPlannerPoolItemsForPlan } from "@/lib/db/planner";
import { getIngredients } from "@/lib/db/ingredients";
import { buildLogMealSelectorOptions } from "@/lib/log/meal-selector-options";
import { buildLogDays, buildVisiblePlannerPoolCards } from "@/lib/log/view-model";
import type { DateRangeValue } from "@/components/planner/date-range-picker";
import { PlannerLogSharedShell } from "@/components/planner/planner-log-shared-shell";
import type { LogIngredientOption } from "@/components/log/log-ingredients-form";
import { planHasShoppingList } from "@/lib/db/shopping-list";
import { requireUser } from "@/lib/auth/session";
import { ensureSelfFamilyMember } from "@/lib/db/family-members";
import { filterFamilyMembersToPlanAudience } from "@/lib/planner/plan-audience";
import { ingredientsToLogIngredientOptions } from "@/lib/ingredients/to-log-ingredient-options";
import {
  resolveTrackDayKey,
  toDateKey,
} from "@/lib/planner/resolve-current-plan";
import { LogMealType } from "@/src/generated/enums";
import { getLogExtrasData, getLogPresetConsumptions, listLogPresets } from "@/lib/db/log-presets";

type PlannerLogCombinedPageProps = {
  planId: string;
  tab?: string;
  memberId?: string;
  /** Track tab day key from the URL; falls back to today / nearest plan day. */
  day?: string;
};

function toInitialDateRange(planSlots: Awaited<ReturnType<typeof getPlanById>>): DateRangeValue {
  if (!planSlots || planSlots.length === 0) {
    const today = toDateKey(new Date());
    return { start: today, end: today };
  }
  const keys = planSlots.map((slot) => toDateKey(slot.date));
  const start = keys.reduce((min, key) => (key < min ? key : min), keys[0]!);
  const end = keys.reduce((max, key) => (key > max ? key : max), keys[0]!);
  return { start, end };
}

export async function PlannerLogCombinedPage({
  planId,
  tab,
  memberId: rawMemberId,
  day: dayFromUrl,
}: PlannerLogCombinedPageProps) {
  const { id: userId } = await requireUser();
  const initialTab = tab === "log" ? "log" : "plan";

  const [
    savedPlan,
    plannerRecipes,
    allRecipes,
    ingredients,
    hasExistingShoppingList,
    familyMembers,
  ] =
    await Promise.all([
      getSavedPlanEditorData(userId, planId),
      initialTab === "plan" ? getRecipes(userId, undefined, undefined, false) : Promise.resolve([]),
      initialTab === "log" ? getRecipes(userId) : Promise.resolve([]),
      getIngredients(userId),
      initialTab === "plan" ? planHasShoppingList(userId, planId) : Promise.resolve(false),
      ensureSelfFamilyMember(userId),
    ]);

  if (!savedPlan) notFound();
  const { slots: planSlots, batches: planBatches, version: planVersion } = savedPlan;

  // Track tab person selector: union of everyone included on any planned meal.
  const planAudienceIds = [
    ...new Set([
      ...planSlots.flatMap((slot) => slot.cookingFamilyMemberIds ?? []),
      ...planBatches.flatMap((batch) =>
        batch.storageRows.flatMap((row) => row.cookingFamilyMemberIds),
      ),
    ]),
  ];
  const planAudienceMembers = filterFamilyMembersToPlanAudience(
    familyMembers,
    planAudienceIds,
  );
  if (planAudienceMembers.length === 0) notFound();

  const selectedFamilyMember =
    planAudienceMembers.find((member) => member.id === rawMemberId) ??
    planAudienceMembers.find((member) => member.isSelf) ??
    planAudienceMembers[0];
  if (!selectedFamilyMember) notFound();
  const log = initialTab === "log"
    ? await getLogByPlanId(userId, planId, selectedFamilyMember.id)
    : null;

  const initialDateRange = toInitialDateRange(planSlots);
  // Default Track day: URL value if present, else today / nearest boundary of this plan.
  const initialSelectedDayKey =
    dayFromUrl ??
    resolveTrackDayKey({
      startDate: new Date(`${initialDateRange.start}T00:00:00.000Z`),
      endDate: new Date(`${initialDateRange.end}T00:00:00.000Z`),
    });

  const ingredientOptions = ingredientsToLogIngredientOptions(ingredients);

  const plannedMealsBySlotKey = Object.fromEntries(
    planSlots.flatMap((slot) => {
      if (!slot.customMeal) return [];
      const mealType =
        slot.mealType === "BREAKFAST"
          ? LogMealType.BREAKFAST
          : slot.mealType === "LUNCH"
            ? LogMealType.LUNCH
            : LogMealType.DINNER;
      const key = `${toDateKey(slot.date)}-${mealType}`;
      return [
        [
          key,
          {
            name: slot.customMeal.name,
            ingredients: slot.customMeal.ingredients.map((row) => ({
              ingredientId: row.ingredientId,
              unitId: row.unitId,
              amount: row.amount,
            })),
          },
        ],
      ];
    }),
  );

  let logData: {
    logId: string;
    days: ReturnType<typeof buildLogDays>;
    plannerPool: ReturnType<typeof buildVisiblePlannerPoolCards>;
    recipeOptions: Array<{
      id: string;
      name: string;
      kind: "repository" | "plan-idea";
      initialRows: { ingredientId: string; unitId: string; amount: number }[];
    }>;
    ingredientOptions: LogIngredientOption[];
    presets: Awaited<ReturnType<typeof listLogPresets>>;
    extrasData: Awaited<ReturnType<typeof getLogExtrasData>>;
  } | null = null;

  if (log) {
    const [presetConsumptions, presets, extrasData, poolItemsRaw] = await Promise.all([
      getLogPresetConsumptions(userId, { logId: log.id, familyMemberId: selectedFamilyMember.id }),
      listLogPresets(userId),
      getLogExtrasData(userId, selectedFamilyMember.id),
      getPlannerPoolItemsForPlan({
        userId,
        planId,
        familyMemberId: selectedFamilyMember.id,
      }),
    ]);
    const days = buildLogDays(
      log.entries,
      [...new Map(planSlots.map((slot) => [toDateKey(slot.date), slot.date])).values()],
      presetConsumptions,
    );
    const plannerPool = buildVisiblePlannerPoolCards({
      items: poolItemsRaw.map((item) => ({
        ...item,
        planSlotId: item.planSlotId,
        dateKey: item.date.toISOString().slice(0, 10),
        mealLabel:
          item.mealType === "BREAKFAST"
            ? "Breakfast"
            : item.mealType === "LUNCH"
              ? "Lunch"
              : item.mealType === "SNACK"
                ? "Snack"
                : "Dinner",
      })),
      entries: log.entries,
    });

    const recipeOptions = buildLogMealSelectorOptions({
      recipes: allRecipes,
      planSlots: planSlots ?? [],
      familyMemberId: selectedFamilyMember.id,
      familyMembers,
    });

    const ingredientOptionsForLog = ingredients.map((ingredient) => ({
      id: ingredient.id,
      name: ingredient.name,
      brand: ingredient.brand,
      descriptor: ingredient.descriptor,
      category: { name: ingredient.category.name },
      defaultUnitId: ingredient.defaultUnitId,
      calories: ingredient.calories,
      proteins: ingredient.proteins,
      fats: ingredient.fats,
      carbs: ingredient.carbs,
      unitConversions: ingredient.unitConversions.map((conversion) => ({
        unitId: conversion.unitId,
        gramsPerUnit: conversion.gramsPerUnit,
        unitName: conversion.unit.name,
        unitNamePlural: conversion.unit.namePlural ?? null,
      })),
    }));

    logData = {
      logId: log.id,
      days,
      plannerPool,
      recipeOptions,
      ingredientOptions: ingredientOptionsForLog,
      presets,
      extrasData,
    };
  }

  return (
    <PlannerLogSharedShell
      planId={planId}
      initialTab={initialTab}
      initialDateRange={initialDateRange}
      initialSelectedDayKey={initialSelectedDayKey}
      initialPlan={planSlots}
      initialVersion={planVersion}
      initialBatches={planBatches}
      plannerRecipes={plannerRecipes}
      ingredientOptions={ingredientOptions}
      plannedMealsBySlotKey={plannedMealsBySlotKey}
      familyMembers={planAudienceMembers}
      familyMemberId={selectedFamilyMember.id}
      logData={logData}
      hasExistingShoppingList={hasExistingShoppingList}
    />
  );
}
