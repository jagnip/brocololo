import { notFound } from "next/navigation";
import { getLogWeek } from "@/lib/db/logs";
import { getPlanById, getPlannerPoolItemsForPlan, getPlansInPeriod } from "@/lib/db/planner";
import { getIngredients } from "@/lib/db/ingredients";
import { getRecipes } from "@/lib/db/recipes";
import { buildLogMealSelectorOptions } from "@/lib/log/meal-selector-options";
import { buildLogDays, buildVisiblePlannerPoolCards } from "@/lib/log/view-model";
import {
  getLogRangeDates,
  getLogWeekDates,
  parseLogDateKey,
  resolveLogSummaryRange,
  toLogDateKey,
} from "@/lib/log/week";
import { LogDayViewController } from "@/components/log/log-day-view";
import { getIngredientFormDependencies } from "@/components/ingredients/form/form-dependencies";
import { requireUser } from "@/lib/auth/session";
import { ensureSelfFamilyMember } from "@/lib/db/family-members";
import { ingredientsToLogIngredientOptions, referencedLogOnlyIngredientOptions } from "@/lib/ingredients/to-log-ingredient-options";
import { ensurePrimaryJournalId, getLogExtrasData, getLogPresetConsumptions, listLogPresets } from "@/lib/db/log-presets";

const MEAL_LABELS = {
  BREAKFAST: "Breakfast",
  LUNCH: "Lunch",
  SNACK: "Snack",
  DINNER: "Dinner",
} as const;

type LogPageProps = {
  memberId?: string;
  day?: string;
  view?: "day" | "summary";
  /** Summary range (inclusive date keys); defaults to the last seven days. */
  from?: string;
  to?: string;
};

export async function LogPage({ memberId: rawMemberId, day, view, from, to }: LogPageProps) {
  const { id: userId } = await requireUser();
  const familyMembers = await ensureSelfFamilyMember(userId);
  const selectedFamilyMember =
    familyMembers.find((member) => member.id === rawMemberId) ??
    familyMembers.find((member) => member.isSelf) ??
    familyMembers[0];
  if (!selectedFamilyMember) notFound();

  const anchor = parseLogDateKey(day) ?? new Date();
  // Day view loads the anchor's Monday–Sunday week; Summary loads its own range.
  const summaryRange =
    view === "summary" ? resolveLogSummaryRange(from, to, new Date()) : null;
  const weekDates = summaryRange ? getLogRangeDates(summaryRange) : getLogWeekDates(anchor);
  const weekStart = weekDates[0]!;
  const weekEnd = weekDates[weekDates.length - 1]!;
  const [entries, ingredients, recipes, ingredientFormDependencies, plans] = await Promise.all([
    getLogWeek({
      userId,
      familyMemberId: selectedFamilyMember.id,
      startDate: weekStart,
      endDate: weekEnd,
    }),
    getIngredients(userId),
    getRecipes(userId),
    getIngredientFormDependencies(),
    getPlansInPeriod(userId, weekStart, weekEnd),
  ]);

  // Plans overlapping the week supply the pool: each plan's unused meals for this
  // person across the whole plan, as plan-owned logs tracked them. The client shows
  // only the selected day's plan; planless days get an empty, free-form log.
  const [planSlotLists, poolItemLists] = await Promise.all([
    Promise.all(plans.map((plan) => getPlanById(userId, plan.id))),
    Promise.all(
      plans.map(async (plan) => {
        const items = await getPlannerPoolItemsForPlan({
          userId,
          planId: plan.id,
          familyMemberId: selectedFamilyMember.id,
        });
        return items.map((item) => ({ ...item, planId: plan.id }));
      }),
    ),
  ]);
  // Date-based logs record extras under the primary journal, which exists even before any meal.
  const presetLogId = await ensurePrimaryJournalId(userId);
  const [presetConsumptions, presets, extrasData] = await Promise.all([
    getLogPresetConsumptions(userId, {
      logId: presetLogId,
      familyMemberId: selectedFamilyMember.id,
    }),
    listLogPresets(userId),
    getLogExtrasData(userId, selectedFamilyMember.id),
  ]);
  const plannerPool = buildVisiblePlannerPoolCards({
    items: poolItemLists.flat().map((item) => ({
      ...item,
      dateKey: toLogDateKey(item.date),
      mealLabel: MEAL_LABELS[item.mealType],
    })),
    entries,
  });
  const referencedLogOnly = referencedLogOnlyIngredientOptions(entries, ingredientFormDependencies.units, ingredientFormDependencies.gramsUnitId);

  return (
    <LogDayViewController
      days={buildLogDays(entries, weekDates, presetConsumptions)}
      familyMembers={familyMembers}
      plannerPool={plannerPool}
      planRanges={plans.map((plan) => ({
        id: plan.id,
        startKey: toLogDateKey(plan.startDate),
        endKey: toLogDateKey(plan.endDate),
      }))}
      initialSelectedDayKey={toLogDateKey(anchor)}
      initialViewMode={view}
      summaryRange={summaryRange ?? undefined}
      calendarNavigation
      familyMemberId={selectedFamilyMember.id}
      allowDayManagement={false}
      recipeOptions={buildLogMealSelectorOptions({
        recipes,
        planSlots: planSlotLists.flatMap((slots) => slots ?? []),
        familyMemberId: selectedFamilyMember.id,
        familyMembers,
      })}
      ingredientOptions={[...ingredientsToLogIngredientOptions(ingredients), ...referencedLogOnly]}
      presets={presets}
      extrasSelections={extrasData.selections}
      deletedPresets={extrasData.deleted}
      presetLogId={presetLogId}
      ingredientFormDependencies={ingredientFormDependencies}
      hideDayPersonInHeader
    />
  );
}
