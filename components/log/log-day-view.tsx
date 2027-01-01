"use client";

import { EmptyState } from "@/components/empty-state";
import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition, useCallback, type ReactNode } from "react";
import {
  DndContext,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
  KeyboardSensor,
  MouseSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ViewTabs } from "@/components/view-tabs";
import { CalendarSearch, Printer } from "lucide-react";
import { useReportSaving, useTopbar } from "@/components/context/topbar-context";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";
import { LogMealType } from "@/src/generated/enums";
import { formatDayLabel } from "@/lib/planner/helpers";
import {
  buildGroupedPlannerPoolCards,
  LOG_MEAL_LABELS,
  type LogDayData,
  type PlannerPoolCardData,
  type PlannerPoolGroupedCardData,
} from "@/lib/log/view-model";
import { LogPlannerPoolCardView } from "./log-planner-pool-card";
import {
  type EditableIngredientRow,
  type LogIngredientOption,
} from "./log-ingredients-form";
import {
  appendNextLogDayAction,
  clearLogEntryAssignmentAction,
  clearLogSlotForDateAction,
  duplicateLogEntryAction,
  moveLogSlotAction,
  placePlannerPoolItemAction,
  removeLogDayAction,
  removeLogMealAction,
  upsertLogSlotAction,
  upsertLogSlotForDateAction,
  saveLogMealAction,
  moveLogMealAction,
} from "@/actions/log-actions";
import { isLogRecipeCardSelected } from "@/lib/log/is-log-recipe-card-selected";
import {
  mealOptionIdFromRecipeCard,
  toPlanIdeaMealOptionId,
  toRepositoryMealOptionId,
  toUpsertLogSlotMealSelection,
  type LogMealSelectorOption,
} from "@/lib/log/meal-selector-options";
import {
  LogActiveDayView,
  type SelectedSlotState,
} from "./log-active-day-view";
import { LogRemoveDayAlertDialog } from "./log-remove-day-alert-dialog";
import { LogDuplicateEntryDialog } from "./log-duplicate-entry-dialog";
import { LogDayPersonToolbarControls } from "./log-day-person-toolbar-controls";
import { LogNavigationControls } from "./log-navigation-controls";
import { getDefaultLogSummaryRange, toLogDateKey } from "@/lib/log/week";
import type { DateRangeValue } from "@/components/planner/date-range-picker";
import type { FamilyMemberRow } from "@/lib/db/family-members";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LogPageSkeleton } from "./log-page-skeleton";
import { LogPlanSummary } from "./log-plan-summary";
import { LogPresetsDialog } from "./log-presets-dialog";
import {
  countedConsumptions,
  summarizeLogPreset,
  type DeletedPresetRef,
  type ExtrasSelectionRow,
  type LogPresetDefinition,
} from "@/lib/log/presets";
import { useLogExtras } from "./use-log-extras";
import { LOG_POINTER_SENSOR_OPTIONS } from "./log-recipe-card";

const MISSING_LOG_CONTEXT_MESSAGE = "Couldn't find this day. Reload and try again.";
const SLOT_NOT_READY_MESSAGE = "Couldn't find this meal. Reload and try again.";
type LogViewMode = "day" | "summary";

const LOG_VIEW_OPTIONS = [
  { value: "day", label: "Day" },
  { value: "summary", label: "Summary" },
] as const satisfies ReadonlyArray<{ value: LogViewMode; label: string }>;

type IngredientFormDependencies = {
  categories: Array<{ id: string; name: string }>;
  units: Array<{ id: string; name: string; namePlural: string | null }>;
  gramsUnitId: string;
  iconOptions: string[];
};

/** Tri-state phone check prevents one-frame desktop fallback on initial mobile render. */
function useIsPhoneViewport() {
  const [isPhone, setIsPhone] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsPhone(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return isPhone;
}

function toRecipeMacros(
  rows: EditableIngredientRow[],
  ingredientOptions: LogIngredientOption[],
) {
  let calories = 0;
  let proteins = 0;
  let fats = 0;
  let carbs = 0;

  const ingredientById = new Map(
    ingredientOptions.map((item) => [item.id, item]),
  );

  for (const row of rows) {
    if (row.amount == null || !row.ingredientId || !row.unitId) {
      continue;
    }

    const ingredient = ingredientById.get(row.ingredientId);
    if (!ingredient) {
      continue;
    }

    const conversion = ingredient.unitConversions.find(
      (item) => item.unitId === row.unitId,
    );
    if (!conversion) {
      continue;
    }

    const grams = row.amount * conversion.gramsPerUnit;
    const nutrientMultiplier = grams / 100;
    calories += ingredient.calories * nutrientMultiplier;
    proteins += ingredient.proteins * nutrientMultiplier;
    fats += ingredient.fats * nutrientMultiplier;
    carbs += ingredient.carbs * nutrientMultiplier;
  }

  const round1 = (value: number) => Math.round(value * 10) / 10;
  return {
    calories: round1(calories),
    proteins: round1(proteins),
    fats: round1(fats),
    carbs: round1(carbs),
  };
}

function toRecipeIngredients(
  rows: EditableIngredientRow[],
  ingredientOptions: LogIngredientOption[],
) {
  const ingredientById = new Map(
    ingredientOptions.map((item) => [item.id, item]),
  );

  return rows.map((row) => {
    const ingredient = row.ingredientId
      ? ingredientById.get(row.ingredientId)
      : null;
    const unit = ingredient?.unitConversions.find(
      (item) => item.unitId === row.unitId,
    );

    return {
      ingredientId: row.ingredientId,
      ingredientName: ingredient?.name ?? null,
      unitId: row.unitId,
      unitName: unit?.unitName ?? null,
      amount: row.amount,
    };
  });
}

export type LogToolbarControls = {
  viewSwitcher: ReactNode;
  filters: ReactNode;
  onEditPresets?: () => void;
};

type LogDayViewProps = {
  days: LogDayData[];
  familyMembers?: FamilyMemberRow[];
  plannerPool?: PlannerPoolCardData[];
  hasPlan?: boolean;
  /** Date-based logs: plans in view. The pool follows the selected day's plan. */
  planRanges?: Array<{ id: string; startKey: string; endKey: string }>;
  initialSelectedDayKey?: string;
  initialViewMode?: LogViewMode;
  calendarNavigation?: boolean;
  /** Date-based Log: the range Summary is showing (inclusive date keys). */
  summaryRange?: DateRangeValue;
  logId?: string;
  presetLogId?: string;
  familyMemberId?: string;
  person?: string;
  dateRange?: DateRangeValue;
  allowDayManagement?: boolean;
  recipeOptions?: LogMealSelectorOption[];
  ingredientOptions?: LogIngredientOption[];
  presets?: LogPresetDefinition[];
  /** The selected person's saved Extras selections, and presets deleted since. */
  extrasSelections?: ExtrasSelectionRow[];
  deletedPresets?: DeletedPresetRef[];
  plannedMealsBySlotKey?: Record<
    string,
    { name: string; ingredients: EditableIngredientRow[] }
  >;
  ingredientFormDependencies?: IngredientFormDependencies;
  hideDayPersonInHeader?: boolean;
  onRegisterToolbarControls?: (controls: LogToolbarControls | null) => void;
  /** Mirrors PlanEditor: drives toolbar spinner while log mutations are in flight. */
  onSaveStatusChange?: (isSaving: boolean) => void;
};

type RemoveDayWarningState = {
  dateKey: string;
  impactedLogMealsCount: number;
  impactedPlanMealsCount: number;
  impactedPresetConsumptionsCount: number;
};

type DuplicateRecipeState = {
  sourceEntryId: string;
  sourceRecipeId: string | null;
  planIdeaCustomName: string | null;
  ingredients: Array<{
    ingredientId: string;
    unitId: string;
    amount: number;
  }>;
};

const DEFAULT_LOG_FAMILY_MEMBERS: FamilyMemberRow[] = [
  { id: "family-self", name: "You", isSelf: true, sortOrder: 0, portionMultiplier: 1 },
  {
    id: "family-member-1",
    name: "Family member",
    isSelf: false,
    sortOrder: 1,
    portionMultiplier: 1,
  },
];

const EMPTY_PLANNER_POOL: PlannerPoolCardData[] = [];
const EMPTY_RECIPE_OPTIONS: LogMealSelectorOption[] = [];
const EMPTY_INGREDIENT_OPTIONS: LogIngredientOption[] = [];
const EMPTY_PRESETS: LogPresetDefinition[] = [];
const EMPTY_EXTRAS_SELECTIONS: ExtrasSelectionRow[] = [];
const EMPTY_DELETED_PRESETS: DeletedPresetRef[] = [];
const EMPTY_PLANNED_MEALS_BY_SLOT_KEY: Record<
  string,
  { name: string; ingredients: EditableIngredientRow[] }
> = {};

export function LogDayViewController({
  days,
  familyMembers = DEFAULT_LOG_FAMILY_MEMBERS,
  plannerPool = EMPTY_PLANNER_POOL,
  hasPlan: hasPlanProp = true,
  planRanges,
  initialSelectedDayKey,
  initialViewMode = "day",
  calendarNavigation = false,
  summaryRange,
  logId,
  presetLogId,
  familyMemberId,
  person,
  dateRange,
  allowDayManagement = true,
  recipeOptions = EMPTY_RECIPE_OPTIONS,
  ingredientOptions = EMPTY_INGREDIENT_OPTIONS,
  presets: initialPresets = EMPTY_PRESETS,
  extrasSelections = EMPTY_EXTRAS_SELECTIONS,
  deletedPresets = EMPTY_DELETED_PRESETS,
  plannedMealsBySlotKey = EMPTY_PLANNED_MEALS_BY_SLOT_KEY,
  ingredientFormDependencies,
  hideDayPersonInHeader = false,
  onRegisterToolbarControls,
  onSaveStatusChange,
}: LogDayViewProps) {
  const selectedFamilyMemberId = familyMemberId ?? person ?? familyMembers[0]?.id;
  const router = useRouter();
  const { isLogFilterPending, setConfig, clearConfig } = useTopbar();
  const isPhoneViewport = useIsPhoneViewport();
  const initialVisibleDays = days.filter((day) => {
    if (!dateRange) return true;
    return day.dateKey >= dateRange.start && day.dateKey <= dateRange.end;
  });
  const defaultDayKey =
    initialSelectedDayKey &&
    initialVisibleDays.some((day) => day.dateKey === initialSelectedDayKey)
      ? initialSelectedDayKey
      : (initialVisibleDays[0]?.dateKey ?? null);
  const [localDays, setLocalDays] = useState(days);
  const [localPlannerPool, setLocalPlannerPool] = useState(plannerPool);
  const [presets, setPresets] = useState(initialPresets);
  const [isPresetsDialogOpen, setIsPresetsDialogOpen] = useState(false);
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(
    defaultDayKey,
  );
  const [viewMode, setViewMode] = useState<LogViewMode>(initialViewMode);
  const [excludedDayKeys, setExcludedDayKeys] = useState<Set<string>>(
    () => new Set(),
  );
  const [selectedSlot, setSelectedSlot] = useState<SelectedSlotState | null>(
    null,
  );
  /** Tracks which day the auto-select effect last applied to; avoids reopening the editor after the user closes it on the same day. */
  const prevSelectedDayKeyForEditorRef = useRef<string | null>(null);
  const [removeDayWarning, setRemoveDayWarning] =
    useState<RemoveDayWarningState | null>(null);
  const [duplicateSource, setDuplicateSource] = useState<DuplicateRecipeState | null>(
    null,
  );
  const [isSaving, startSavingTransition] = useTransition();
  const [isAddingDay, startAddDayTransition] = useTransition();
  const [isRemovingDay, startRemoveDayTransition] = useTransition();
  // Removing a logged meal waits on the server before the pool refreshes: pulse meanwhile.
  const [isRemovingSlot, startRemoveSlotTransition] = useTransition();
  // Dropping a planned meal shows it optimistically; keep the Log busy until it is saved.
  const [isPlacingMeal, startPlaceMealTransition] = useTransition();
  const [isDayNavigating, startDayNavigation] = useTransition();
  // Day ↔ Summary is a page change: show the loading skeleton, not the filter pulse.
  const [isSwitchingView, startViewSwitch] = useTransition();
  // Pulse the Log body while a day change loads, like person and ingredient filters.
  const isContentPending = isLogFilterPending || isDayNavigating || isRemovingSlot || isPlacingMeal;
  // Person, day and range show the new choice at once while the page loads, so repeated taps on
  // the arrows keep stepping from where the last tap landed.
  const [optimisticDayKey, setOptimisticDayKey] = useOptimistic(selectedDayKey);
  const [optimisticMemberId, setOptimisticMemberId] = useOptimistic(selectedFamilyMemberId);
  const resolvedSummaryRange = useMemo(
    () => summaryRange ?? getDefaultLogSummaryRange(new Date()),
    [summaryRange],
  );
  const [optimisticRange, setOptimisticRange] = useOptimistic(resolvedSummaryRange);
  const sensors = useSensors(
    useSensor(PointerSensor, LOG_POINTER_SENSOR_OPTIONS),
    useSensor(KeyboardSensor),
  );
  // Custom-meals Log: tap opens a meal; drag needs a long press on touch or 5px of mouse travel.
  const mealSensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 300, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );
  const updateDayConsumptions = useCallback(
    (
      dateKey: string,
      updater: (rows: NonNullable<LogDayData["presetConsumptions"]>) => NonNullable<LogDayData["presetConsumptions"]>,
    ) => {
      setLocalDays((current) =>
        current.map((day) =>
          day.dateKey === dateKey ? { ...day, presetConsumptions: updater(day.presetConsumptions ?? []) } : day,
        ),
      );
    },
    [],
  );
  const extras = useLogExtras({
    logId: presetLogId ?? logId,
    familyMemberId: selectedFamilyMemberId,
    dateKey: selectedDayKey,
    presets,
    ingredientOptions,
    initialSelections: extrasSelections,
    initialDeleted: deletedPresets,
    consumptions: localDays.find((day) => day.dateKey === selectedDayKey)?.presetConsumptions ?? [],
    updateConsumptions: updateDayConsumptions,
  });
  const resolveExtrasSelection = extras.resolveSelection;
  // Recorded counts stay on localDays; only presets shown that day count toward its totals.
  const visibleDays = useMemo(
    () =>
      localDays
        .filter((day) => {
          if (!dateRange) return true;
          return day.dateKey >= dateRange.start && day.dateKey <= dateRange.end;
        })
        .map((day) => ({
          ...day,
          presetConsumptions: countedConsumptions(day.presetConsumptions ?? [], resolveExtrasSelection(day.dateKey)),
        })),
    [dateRange, localDays, resolveExtrasSelection],
  );
  const extrasSummaries = useMemo(
    () => Object.fromEntries(presets.map((preset) => [preset.id, summarizeLogPreset(preset, ingredientOptions)])),
    [ingredientOptions, presets],
  );
  const reportDayCount = visibleDays.filter(
    (day) => !excludedDayKeys.has(day.dateKey),
  ).length;

  // Planless days are free-form: no pool. Plan days show only their own plan's meals.
  const activePlanId = planRanges
    ? (planRanges.find(
        (plan) =>
          selectedDayKey != null &&
          selectedDayKey >= plan.startKey &&
          selectedDayKey <= plan.endKey,
      )?.id ?? null)
    : undefined;
  const hasPlan = activePlanId === undefined ? hasPlanProp : activePlanId !== null;
  const visiblePlannerPool = useMemo(
    () =>
      localPlannerPool.filter((item) => {
        if (activePlanId !== undefined && item.planId !== activePlanId) return false;
        if (!dateRange) return true;
        const dateKey = item.date.toISOString().slice(0, 10);
        return dateKey >= dateRange.start && dateKey <= dateRange.end;
      }),
    [activePlanId, dateRange, localPlannerPool],
  );
  // Pool list is local so drag-drop can remove cards optimistically before refresh.
  const groupedPlannerPool = buildGroupedPlannerPoolCards(visiblePlannerPool);
  const isLogActionPending =
    isSaving ||
    isAddingDay ||
    isRemovingDay ||
    isRemovingSlot ||
    isPlacingMeal;

  useEffect(() => {
    onSaveStatusChange?.(isLogActionPending);
    return () => onSaveStatusChange?.(false);
  }, [isLogActionPending, onSaveStatusChange]);
  useReportSaving("log", isLogActionPending);

  useEffect(() => {
    setLocalDays(days);
  }, [days]);

  useEffect(() => {
    // Browser back/forward changes the URL's view without a tab click.
    setViewMode(initialViewMode);
  }, [initialViewMode]);

  useEffect(() => {
    setLocalPlannerPool(plannerPool);
  }, [plannerPool]);

  useEffect(() => {
    setPresets(initialPresets);
  }, [initialPresets]);

  useEffect(() => {
    if (!initialSelectedDayKey) {
      return;
    }

    const existsInDays = visibleDays.some(
      (day) => day.dateKey === initialSelectedDayKey,
    );
    if (!existsInDays) {
      return;
    }

    // Keep client selection in sync with URL day changes (e.g. after adding a new day).
    setSelectedDayKey((prev) =>
      prev === initialSelectedDayKey ? prev : initialSelectedDayKey,
    );
    setSelectedSlot((prev) =>
      prev?.dayKey === initialSelectedDayKey ? prev : null,
    );
  }, [initialSelectedDayKey, visibleDays]);

  useEffect(() => {
    if (!selectedDayKey || visibleDays.length === 0) {
      setSelectedDayKey(visibleDays[0]?.dateKey ?? null);
      return;
    }

    const stillExists = visibleDays.some((day) => day.dateKey === selectedDayKey);
    if (!stillExists) {
      setSelectedDayKey(visibleDays[0]?.dateKey ?? null);
      setSelectedSlot(null);
    }
  }, [selectedDayKey, visibleDays]);

  useEffect(() => {
    // Wait for viewport detection; prevents opening details by default on phones.
    if (isPhoneViewport === undefined) {
      return;
    }

    // Phone-only behavior: details stay closed until the user explicitly opens one.
    if (isPhoneViewport) {
      return;
    }

    if (!selectedDayKey) {
      return;
    }

    const activeDay = visibleDays.find((day) => day.dateKey === selectedDayKey);
    if (!activeDay) {
      return;
    }

    // Selection already matches this day — keep ref in sync for the "dismiss on same day" case below.
    if (selectedSlot?.dayKey === selectedDayKey) {
      prevSelectedDayKeyForEditorRef.current = selectedDayKey;
      return;
    }

    const dayKeyChanged =
      prevSelectedDayKeyForEditorRef.current !== selectedDayKey;

    // User dismissed the details panel on this day; do not immediately re-select the first entry.
    if (!dayKeyChanged && selectedSlot === null) {
      return;
    }

    for (const slot of activeDay.slots) {
      if (!slot.entryId) {
        continue;
      }

      const firstRecipe = slot.recipes[0];
      prevSelectedDayKeyForEditorRef.current = selectedDayKey;
      setSelectedSlot({
        dayKey: activeDay.dateKey,
        mealType: slot.mealType,
        entryId: slot.entryId,
        entryRecipeId: firstRecipe?.entryRecipeId ?? null,
        mealLabel: slot.label,
        selectedMealOptionId: firstRecipe
          ? mealOptionIdFromRecipeCard({
              sourceRecipeId: firstRecipe.sourceRecipeId,
              planIdeaCustomName: firstRecipe.planIdeaCustomName,
            })
          : null,
        initialSelectedMealOptionId: firstRecipe
          ? mealOptionIdFromRecipeCard({
              sourceRecipeId: firstRecipe.sourceRecipeId,
              planIdeaCustomName: firstRecipe.planIdeaCustomName,
            })
          : null,
        planSlotId: firstRecipe?.planSlotId ?? null,
        subtitle: `${formatDayLabel(activeDay.date)}`,
        initialRows:
          firstRecipe?.ingredients?.map((ingredient) => ({
            ingredientId: ingredient.ingredientId,
            unitId: ingredient.unitId,
            amount: ingredient.amount,
          })) ?? [],
      });
      return;
    }
  }, [isPhoneViewport, selectedDayKey, selectedSlot, visibleDays]);

  const selectEmptySlot = (
    day: LogDayData,
    slot: LogDayData["slots"][number],
  ) => {
    // Match recipe-card UX: second click on the same empty slot closes details.
    if (
      selectedSlot &&
      selectedSlot.dayKey === day.dateKey &&
      selectedSlot.mealType === slot.mealType &&
      selectedSlot.entryId === slot.entryId &&
      selectedSlot.selectedMealOptionId === null &&
      selectedSlot.entryRecipeId === null
    ) {
      setSelectedSlot(null);
      return;
    }

    const planned = plannedMealsBySlotKey[`${day.dateKey}-${slot.mealType}`];
    const plannedMealOptionId = planned
      ? toPlanIdeaMealOptionId(planned.name)
      : null;

    setSelectedSlot({
      dayKey: day.dateKey,
      mealType: slot.mealType,
      entryId: slot.entryId ?? `new-${day.dateKey}-${slot.mealType}`,
      entryRecipeId: null,
      mealLabel: slot.label,
      selectedMealOptionId: plannedMealOptionId,
      initialSelectedMealOptionId: plannedMealOptionId,
      planSlotId: null,
      subtitle: (() => {
        if (!planned) {
          return `${formatDayLabel(day.date)}`;
        }
        return `${planned.name} · ${formatDayLabel(day.date)}`;
      })(),
      initialRows: planned?.ingredients ?? [],
    });
  };

  const selectRecipeSlot = (
    day: LogDayData,
    slot: LogDayData["slots"][number],
    recipe: LogDayData["slots"][number]["recipes"][number],
  ) => {
    if (!recipe.entryId) {
      toast.error("This recipe can't be edited yet.");
      return;
    }

    // Second click on the same card closes the details panel (selection toggles).
    if (
      selectedSlot &&
      isLogRecipeCardSelected(
        {
          dayKey: selectedSlot.dayKey,
          mealType: selectedSlot.mealType,
          entryRecipeId: selectedSlot.entryRecipeId,
          selectedMealOptionId: selectedSlot.selectedMealOptionId,
        },
        day.dateKey,
        slot,
        recipe,
      )
    ) {
      setSelectedSlot(null);
      return;
    }

    setSelectedSlot({
      dayKey: day.dateKey,
      mealType: slot.mealType,
      entryId: recipe.entryId,
      entryRecipeId: recipe.entryRecipeId,
      mealLabel: slot.label,
      selectedMealOptionId: mealOptionIdFromRecipeCard({
        sourceRecipeId: recipe.sourceRecipeId,
        planIdeaCustomName: recipe.planIdeaCustomName,
      }),
      initialSelectedMealOptionId: mealOptionIdFromRecipeCard({
        sourceRecipeId: recipe.sourceRecipeId,
        planIdeaCustomName: recipe.planIdeaCustomName,
      }),
      planSlotId: recipe.planSlotId ?? null,
      subtitle: `${formatDayLabel(day.date)}`,
      initialRows:
        recipe.ingredients?.map((ingredient) => ({
          ingredientId: ingredient.ingredientId,
          unitId: ingredient.unitId,
          amount: ingredient.amount,
        })) ?? [],
    });
  };

  const handleSelectedRecipeChange = (nextMealOptionId: string | null) => {
    setSelectedSlot((prev) => {
      if (!prev) {
        return prev;
      }

      if (!nextMealOptionId) {
        return {
          ...prev,
          selectedMealOptionId: null,
          planSlotId: null,
          initialRows: [],
        };
      }

      const selectedOption = recipeOptions.find(
        (recipeOption) => recipeOption.id === nextMealOptionId,
      );

      return {
        ...prev,
        selectedMealOptionId: nextMealOptionId,
        // New idea-meal selection uses FIFO on save; only keep slot when re-editing unchanged.
        planSlotId:
          nextMealOptionId === prev.initialSelectedMealOptionId
            ? prev.planSlotId
            : null,
        initialRows: selectedOption?.initialRows ?? [],
      };
    });
  };

  const handleSlotSave = async (rows: EditableIngredientRow[]) => {
    if (!selectedFamilyMemberId) {
      toast.error(MISSING_LOG_CONTEXT_MESSAGE);
      return;
    }
    if (!selectedSlot) {
      toast.error("Choose a meal first.");
      return;
    }

    // Snapshot selection at submit-time so async save uses stable identifiers.
    const activeSelection = selectedSlot;
    const completeRows = rows.filter(
      (row): row is { ingredientId: string; unitId: string; amount: number } =>
        row.ingredientId != null &&
        row.unitId != null &&
        row.amount != null &&
        row.amount > 0,
    );

    startSavingTransition(async () => {
      const mealSelection = toUpsertLogSlotMealSelection({
        selectedMealOptionId: activeSelection.selectedMealOptionId,
        planSlotId: activeSelection.planSlotId,
      });

      const payload = { familyMemberId: selectedFamilyMemberId, ...mealSelection, ingredients: completeRows };
      if (!logId || activeSelection.entryId.startsWith("new-")) {
        const result = await upsertLogSlotForDateAction({
          ...payload,
          dateKey: activeSelection.dayKey,
          mealType: activeSelection.mealType,
        });
        if (result.type === "error") {
          toast.error(result.message);
          return;
        }
        setSelectedSlot((prev) => prev === activeSelection ? {
          ...prev,
          entryId: result.entryId,
          entryRecipeId: result.entryRecipeId,
          initialRows: rows,
          initialSelectedMealOptionId: activeSelection.selectedMealOptionId,
        } : prev);
        router.refresh();
        toast.success("Ingredients updated");
        return;
      }

      const result = await upsertLogSlotAction({ ...payload, logId, entryId: activeSelection.entryId });
      if (result.type === "error") {
        toast.error(result.message);
        return;
      }

      const nextMacros = toRecipeMacros(rows, ingredientOptions);
      const nextIngredients = toRecipeIngredients(rows, ingredientOptions);

      setLocalDays((prev) => {
        const selectedMealOption = recipeOptions.find(
          (recipeOption) =>
            recipeOption.id === activeSelection.selectedMealOptionId,
        );
        const hasMealSelection = activeSelection.selectedMealOptionId != null;
        const isRepositoryMeal = selectedMealOption?.kind === "repository";

        return prev.map((mappedDay) => ({
          ...mappedDay,
          slots: mappedDay.slots.map((mappedSlot) => {
            if (mappedSlot.entryId !== activeSelection.entryId) {
              return mappedSlot;
            }

            const existingIndex = mappedSlot.recipes.findIndex(
              (recipe) => recipe.entryId === activeSelection.entryId,
            );
            const existingRecipe =
              existingIndex >= 0 ? mappedSlot.recipes[existingIndex] : null;

            const nextRecipeCard = {
              ...(existingRecipe ?? {
                id: `temp-${activeSelection.entryId}`,
                entryId: activeSelection.entryId,
                entryRecipeId: null,
                sourceRecipeId: null,
                planIdeaCustomName: null,
                mealLabel: mappedSlot.label,
                cardKind: "custom" as const,
                title: `Custom ${mappedSlot.label.toLowerCase()}`,
                slug: null,
                imageUrl: null,
                calories: 0,
                proteins: 0,
                fats: 0,
                carbs: 0,
                ingredients: [],
              }),
              id:
                !hasMealSelection
                  ? `custom-${activeSelection.entryId}`
                  : (existingRecipe?.id ?? `temp-${activeSelection.entryId}`),
              entryRecipeId:
                !hasMealSelection
                  ? null
                  : (existingRecipe?.entryRecipeId ??
                    activeSelection.entryRecipeId),
              sourceRecipeId: mealSelection.recipeId,
              planSlotId: mealSelection.planIdeaCustomName
                ? (activeSelection.planSlotId ??
                  existingRecipe?.planSlotId ??
                  null)
                : (existingRecipe?.planSlotId ?? null),
              planIdeaCustomName: mealSelection.planIdeaCustomName,
              cardKind: isRepositoryMeal
                ? ("recipe" as const)
                : ("custom" as const),
              title: hasMealSelection
                ? (selectedMealOption?.name ??
                  existingRecipe?.title ??
                  `Custom ${mappedSlot.label.toLowerCase()}`)
                : `Custom ${mappedSlot.label.toLowerCase()}`,
              slug: isRepositoryMeal ? existingRecipe?.slug ?? null : null,
              imageUrl: isRepositoryMeal ? existingRecipe?.imageUrl ?? null : null,
              ...nextMacros,
              ingredients: nextIngredients,
            };

            const nextRecipes = [...mappedSlot.recipes];
            if (!hasMealSelection && nextIngredients.length === 0) {
              if (existingIndex >= 0) {
                nextRecipes.splice(existingIndex, 1);
              }
            } else if (existingIndex >= 0) {
              nextRecipes[existingIndex] = nextRecipeCard;
            } else {
              nextRecipes.unshift(nextRecipeCard);
            }

            return {
              ...mappedSlot,
              recipes: nextRecipes,
            };
          }),
        }));
      });

      // Keep the inline form in sync after successful save.
      setSelectedSlot((prev) =>
        prev == null
          ? prev
          : {
              ...prev,
              initialRows: rows,
              initialSelectedMealOptionId: activeSelection.selectedMealOptionId,
            },
      );
      toast.success("Ingredients updated");
    });
  };

  // Planned meal being dragged, for the DragOverlay: the phone pool scrolls sideways and clips its cards.
  const [draggedPoolItem, setDraggedPoolItem] = useState<PlannerPoolGroupedCardData | null>(null);
  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current;
    setDraggedPoolItem(data?.type === "planner-pool-item" ? (data.item as PlannerPoolGroupedCardData) : null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setDraggedPoolItem(null);
    const activeData = event.active.data.current;
    const overData = event.over?.data.current;
    if (!activeData || !overData) return;
    if (overData.type === "log-slot" && selectedFamilyMemberId) {
      if (activeData.type === "log-meal" && activeData.mealId) {
        startPlaceMealTransition(async () => {
          const result = await moveLogMealAction({ familyMemberId: selectedFamilyMemberId, mealId: activeData.mealId, targetMealType: overData.mealType });
          if (result.type === "error") toast.error(result.message);
          else router.refresh();
        });
        return;
      }
      if (activeData.type === "planner-pool-item") {
        const item = activeData.item as PlannerPoolCardData;
        const previousDays = localDays;
        const previousPlannerPool = localPlannerPool;
        // Optimistic: the meal appears in its slot and leaves the pool at once, so a second drop of the
        // same planned meal can't reach the server (it would fail: the plan slot is already linked).
        const optimisticMeal = {
          id: `placed-${overData.dateKey}-${overData.mealType}-${item.id}`,
          entryId: overData.entryId ?? `new-${overData.dateKey}-${overData.mealType}`,
          entryRecipeId: null,
          planSlotId: item.planSlotId,
          plannedPoolDate: item.date,
          plannedPoolPlanId: item.planId,
          plannedPoolMealType: item.mealType,
          sourceRecipeId: item.sourceRecipeId,
          planIdeaCustomName: item.sourceRecipeId == null ? item.title : null,
          mealLabel: "",
          cardKind: item.sourceRecipeId == null ? ("custom" as const) : ("recipe" as const),
          title: item.title,
          slug: null,
          imageUrl: item.imageUrl,
          calories: 0,
          proteins: 0,
          fats: 0,
          carbs: 0,
          ingredients: item.ingredients.map((ingredient) => ({
            ingredientId: ingredient.ingredientId,
            ingredientName: null,
            unitId: ingredient.unitId,
            unitName: null,
            amount: ingredient.amount,
          })),
        };
        setLocalDays((current) =>
          current.map((day) =>
            day.dateKey !== overData.dateKey
              ? day
              : {
                  ...day,
                  slots: day.slots.map((slot) =>
                    slot.mealType !== overData.mealType
                      ? slot
                      : { ...slot, recipes: [...slot.recipes, { ...optimisticMeal, mealLabel: slot.label }] },
                  ),
                },
          ),
        );
        setLocalPlannerPool((current) => current.filter((pooled) => pooled.planSlotId !== item.planSlotId));
        startPlaceMealTransition(async () => {
          try {
            const result = await saveLogMealAction({ familyMemberId: selectedFamilyMemberId, dateKey: overData.dateKey, mealType: overData.mealType, kind: item.sourceRecipeId ? "RECIPE" : "CUSTOM", sourceRecipeId: item.sourceRecipeId, planSlotId: item.planSlotId, customName: item.sourceRecipeId ? null : item.title, ingredients: item.ingredients });
            if (result.type === "error") throw new Error(result.message);
            router.refresh();
          } catch (error) {
            setLocalDays(previousDays);
            setLocalPlannerPool(previousPlannerPool);
            toast.error(error instanceof Error ? error.message : "Couldn't save meal. Try again.");
          }
        });
        return;
      }
    }
    if (activeData.type === "log-slot-item" && overData.type === "log-slot") {
      if (!selectedFamilyMemberId) {
        toast.error(MISSING_LOG_CONTEXT_MESSAGE);
        return;
      }
      const day = localDays.find((item) => item.dateKey === activeData.dateKey);
      const source = day?.slots.find((slot) => slot.mealType === activeData.mealType);
      const target = day?.slots.find((slot) => slot.mealType === overData.mealType);
      if (!day || day.dateKey !== overData.dateKey || !source || !target ||
          !source.entryId || source.entryId !== activeData.entryId || source === target) return;
      if (logId && !target.entryId) {
        toast.error(SLOT_NOT_READY_MESSAGE);
        return;
      }

      const previousDays = localDays;
      const previousSelectedSlot = selectedSlot;
      const targetId = target.entryId ?? `new-${day.dateKey}-${target.mealType}`;
      setLocalDays((days) => days.map((item) => item.dateKey !== day.dateKey ? item : {
        ...item,
        slots: item.slots.map((slot) => {
          if (slot.mealType === source.mealType) return {
            ...slot,
            recipes: target.recipes.map((recipe) => ({ ...recipe, entryId: source.entryId, mealLabel: source.label })),
          };
          if (slot.mealType === target.mealType) return {
            ...slot,
            entryId: targetId,
            recipes: source.recipes.map((recipe) => ({ ...recipe, entryId: targetId, mealLabel: target.label })),
          };
          return slot;
        }),
      }));
      setSelectedSlot(null);
      startPlaceMealTransition(async () => {
        try {
          const result = await moveLogSlotAction({
            sourceEntryId: source.entryId!,
            targetEntryId: target.entryId ?? undefined,
            date: day.dateKey,
            targetMealType: target.mealType,
            familyMemberId: selectedFamilyMemberId,
          });
          if (result.type === "error") throw new Error(result.message);
          if (!target.entryId) {
            setLocalDays((days) => days.map((item) => item.dateKey !== day.dateKey ? item : {
              ...item,
              slots: item.slots.map((slot) => slot.mealType !== target.mealType ? slot : {
                ...slot,
                entryId: result.targetEntryId,
                recipes: slot.recipes.map((recipe) => ({ ...recipe, entryId: result.targetEntryId })),
              }),
            }));
          }
          router.refresh();
        } catch (error) {
          setLocalDays(previousDays);
          setSelectedSlot(previousSelectedSlot);
          toast.error(error instanceof Error ? error.message : "Couldn't move meal. Try again.");
        }
      });
      return;
    }
    if (activeData.type !== "planner-pool-item" || overData.type !== "log-slot")
      return;

    if (!selectedFamilyMemberId) {
      toast.error(MISSING_LOG_CONTEXT_MESSAGE);
      return;
    }
    // Plan-owned logs pre-create entries; date-based logs create them on save.
    if (logId && !overData.entryId) {
      toast.error(SLOT_NOT_READY_MESSAGE);
      return;
    }

    const plannerItem = activeData.item as PlannerPoolCardData;
    const targetDayKey = (overData.dateKey as string) ?? null;
    const targetMealType =
      (overData.mealType as LogDayData["slots"][number]["mealType"] | undefined) ??
      null;
    const targetEntryId =
      (overData.entryId as string | undefined) ??
      `new-${targetDayKey}-${targetMealType}`;
    const previousDays = localDays;
    const previousPlannerPool = localPlannerPool;
    const previousSelectedDayKey = selectedDayKey;
    const previousSelectedSlot = selectedSlot;
    const targetDay = previousDays.find((day) => day.dateKey === targetDayKey) ?? null;
    const targetSlot =
      targetDay?.slots.find((slot) => slot.mealType === targetMealType) ?? null;

    if (!targetDay || !targetSlot || (logId && !targetSlot.entryId)) {
      toast.error("This meal can't go here.");
      return;
    }

    const initialRows = plannerItem.ingredients.map((ingredient) => ({
      ingredientId: ingredient.ingredientId,
      unitId: ingredient.unitId,
      amount: ingredient.amount,
    }));

    // Optimistic card shown immediately on drop to avoid snap-back before server confirms.
    const optimisticRecipe = {
      id: `placed-${targetEntryId}-${plannerItem.id}`,
      entryId: targetEntryId,
      entryRecipeId: null,
      planSlotId: plannerItem.planSlotId,
      plannedPoolDate: plannerItem.date,
      plannedPoolPlanId: plannerItem.planId,
      plannedPoolMealType: plannerItem.mealType,
      sourceRecipeId: plannerItem.sourceRecipeId,
      planIdeaCustomName:
        plannerItem.sourceRecipeId == null ? plannerItem.title : null,
      mealLabel: targetSlot.label,
      cardKind:
        plannerItem.sourceRecipeId == null
          ? ("custom" as const)
          : ("recipe" as const),
      title: plannerItem.title,
      slug: null,
      imageUrl: plannerItem.imageUrl,
      calories: 0,
      proteins: 0,
      fats: 0,
      carbs: 0,
      ingredients: initialRows.map((ingredient) => ({
        ingredientId: ingredient.ingredientId,
        ingredientName: null,
        unitId: ingredient.unitId,
        unitName: null,
        amount: ingredient.amount,
      })),
    };

    setLocalDays((prev) =>
      prev.map((day) => ({
        ...day,
        slots: day.slots.map((slot) => {
          if (day.dateKey !== targetDay.dateKey || slot.mealType !== targetSlot.mealType) {
            return slot;
          }
          return {
            ...slot,
            recipes: [...slot.recipes, optimisticRecipe],
          };
        }),
      })),
    );

    setLocalPlannerPool((prev) => prev.filter((item) => item.planSlotId !== plannerItem.planSlotId));

    // Open details immediately for the dropped meal.
    setSelectedDayKey(targetDay.dateKey);
    setSelectedSlot({
      dayKey: targetDay.dateKey,
      mealType: targetSlot.mealType,
      entryId: targetEntryId,
      entryRecipeId: null,
      mealLabel: targetSlot.label,
      selectedMealOptionId:
        plannerItem.sourceRecipeId != null
          ? toRepositoryMealOptionId(plannerItem.sourceRecipeId)
          : toPlanIdeaMealOptionId(plannerItem.title),
      initialSelectedMealOptionId:
        plannerItem.sourceRecipeId != null
          ? toRepositoryMealOptionId(plannerItem.sourceRecipeId)
          : toPlanIdeaMealOptionId(plannerItem.title),
      planSlotId: plannerItem.planSlotId,
      subtitle: `${formatDayLabel(targetDay.date)}`,
      initialRows,
    });

    startPlaceMealTransition(async () => {
      const rollback = (message: string) => {
        // Roll back optimistic card/selection if persistence fails.
        setLocalDays(previousDays);
        setLocalPlannerPool(previousPlannerPool);
        setSelectedDayKey(previousSelectedDayKey);
        setSelectedSlot(previousSelectedSlot);
        toast.error(message);
      };

      try {
        if (logId) {
          const result = await placePlannerPoolItemAction({
            logId,
            familyMemberId: selectedFamilyMemberId,
            entryId: targetEntryId,
            sourceRecipeId: plannerItem.sourceRecipeId,
            planSlotId: plannerItem.planSlotId,
            ingredients: plannerItem.ingredients,
          });
          if (result.type === "error") {
            rollback(result.message);
            return;
          }
          router.refresh();
          return;
        }

        const result = await saveLogMealAction({
          familyMemberId: selectedFamilyMemberId,
          dateKey: targetDay.dateKey,
          mealType: targetSlot.mealType,
          kind: plannerItem.sourceRecipeId ? "RECIPE" : "CUSTOM",
          sourceRecipeId: plannerItem.sourceRecipeId,
          customName: plannerItem.sourceRecipeId == null ? plannerItem.title : null,
          planSlotId: plannerItem.planSlotId,
          ingredients: plannerItem.ingredients,
        });
        if (result.type === "error") {
          rollback(result.message);
          return;
        }
        // Swap the temporary key for the created entry so later edits update it.
        setSelectedSlot((prev) =>
          prev?.entryId === targetEntryId
            ? { ...prev, entryId: result.entryId, entryRecipeId: result.mealId }
            : prev,
        );
        router.refresh();
      } catch {
        rollback("Couldn't add meal. Try again.");
      }
    });
  };

  const handleRemovePlacedRecipe = (slot: LogDayData["slots"][number], meal?: LogDayData["slots"][number]["recipes"][number]) => {
    if (!selectedFamilyMemberId) {
      toast.error(MISSING_LOG_CONTEXT_MESSAGE);
      return;
    }
    if (!slot.entryId) {
      toast.error(SLOT_NOT_READY_MESSAGE);
      return;
    }

    const previousDays = localDays;
    const previousPlannerPool = localPlannerPool;
    const previousSelectedDayKey = selectedDayKey;
    const previousSelectedSlot = selectedSlot;
    const targetDay = previousDays.find((day) =>
      day.slots.some((candidateSlot) => candidateSlot.entryId === slot.entryId),
    );
    const targetDate = targetDay?.date ?? new Date();
    const targetDateKey = targetDay?.dateKey ?? targetDate.toISOString().slice(0, 10);
    const removedRecipe = meal ?? slot.recipes[0] ?? null;
    const poolDate = removedRecipe?.plannedPoolDate ?? targetDate;
    const poolDateKey =
      removedRecipe?.plannedPoolDate?.toISOString().slice(0, 10) ??
      targetDateKey;
    const poolMealType = removedRecipe?.plannedPoolMealType ?? slot.mealType;
    const poolMealLabel = LOG_MEAL_LABELS[poolMealType];
    const optimisticPoolIngredients =
      removedRecipe?.ingredients?.flatMap((ingredient) => {
        if (
          ingredient.ingredientId == null ||
          ingredient.unitId == null ||
          ingredient.amount == null
        ) {
          return [];
        }
        return [
          {
            ingredientId: ingredient.ingredientId,
            unitId: ingredient.unitId,
            amount: ingredient.amount,
          },
        ];
      }) ?? [];

    const optimisticPoolItem =
      removedRecipe?.planSlotId && targetDay != null
        ? {
            id: `plan-${removedRecipe.planSlotId}`,
            planSlotId: removedRecipe.planSlotId,
            // The pool only shows the selected day's plan, so the card needs its plan id to appear now.
            planId: activePlanId ?? undefined,
            date: poolDate,
            dateKey: poolDateKey,
            mealType: poolMealType,
            mealLabel: poolMealLabel,
            title: removedRecipe.title,
            sourceRecipeId: removedRecipe.sourceRecipeId,
            imageUrl: removedRecipe.imageUrl,
            ingredients: optimisticPoolIngredients,
          }
        : null;

    // Optimistically clear slot and close details immediately.
    setLocalDays((prev) =>
      prev.map((day) => ({
        ...day,
        slots: day.slots.map((s) =>
          s.entryId === slot.entryId ? { ...s, recipes: meal ? s.recipes.filter((recipe) => recipe.entryRecipeId !== meal.entryRecipeId) : [] } : s,
        ),
      })),
    );

    if (optimisticPoolItem) {
      setLocalPlannerPool((prev) => {
        if (prev.some((poolItem) => poolItem.id === optimisticPoolItem.id)) {
          return prev;
        }
        return [optimisticPoolItem, ...prev];
      });
    }

    // Keep the details column open: if this slot is being edited, clear it in place.
    setSelectedSlot((prev) =>
      prev != null && prev.dayKey === targetDateKey && prev.mealType === slot.mealType
        ? {
            ...prev,
            entryRecipeId: null,
            selectedMealOptionId: null,
            initialSelectedMealOptionId: null,
            planSlotId: null,
            initialRows: [],
          }
        : prev,
    );

    startRemoveSlotTransition(async () => {
      // Date-based Log has no plan-owned log id: clear the slot by person, date and meal.
      try {
      const result = meal?.entryRecipeId
        ? await removeLogMealAction({ familyMemberId: selectedFamilyMemberId, mealId: meal.entryRecipeId })
        : logId
        ? await clearLogEntryAssignmentAction({
            logId,
            familyMemberId: selectedFamilyMemberId,
            entryId: slot.entryId!,
          })
        : await clearLogSlotForDateAction({
            familyMemberId: selectedFamilyMemberId,
            dateKey: targetDateKey,
            mealType: slot.mealType,
          });

      if (result.type === "error") {
        // Restore slot/pool/selection state when optimistic remove fails.
        setLocalDays(previousDays);
        setLocalPlannerPool(previousPlannerPool);
        setSelectedDayKey(previousSelectedDayKey);
        setSelectedSlot(previousSelectedSlot);
        toast.error(result.message);
        return;
      }

      router.refresh();
      } catch {
        setLocalDays(previousDays);
        setLocalPlannerPool(previousPlannerPool);
        setSelectedDayKey(previousSelectedDayKey);
        setSelectedSlot(previousSelectedSlot);
        toast.error("Couldn't remove meal. Try again.");
      }
    });
  };

  const handleOpenDuplicateDialog = (
    recipe: LogDayData["slots"][number]["recipes"][number],
  ) => {
    if (!recipe.entryId) {
      toast.error("Couldn't find this meal. Reload and try again.");
      return;
    }

    const copyIngredients =
      recipe.ingredients?.flatMap((ingredient) => {
        if (
          ingredient.ingredientId == null ||
          ingredient.unitId == null ||
          ingredient.amount == null
        ) {
          return [];
        }
        return [
          {
            ingredientId: ingredient.ingredientId,
            unitId: ingredient.unitId,
            amount: ingredient.amount,
          },
        ];
      }) ?? [];

    setDuplicateSource({
      sourceEntryId: recipe.entryId,
      sourceRecipeId: recipe.sourceRecipeId,
      planIdeaCustomName: recipe.planIdeaCustomName ?? null,
      ingredients: copyIngredients,
    });
  };

  const handleDuplicateEntry = (payload: {
    targetDay: string;
    targetMealType: LogMealType;
  }) => {
    if (!selectedFamilyMemberId) {
      toast.error(MISSING_LOG_CONTEXT_MESSAGE);
      return;
    }
    if (!duplicateSource) {
      return;
    }

    const targetDay = visibleDays.find((day) => day.dateKey === payload.targetDay);
    if (!targetDay) {
      toast.error("Selected date is not available in this log");
      return;
    }

    const targetSlot = targetDay.slots.find(
      (slot) => slot.mealType === payload.targetMealType,
    );
    // Plan-owned logs pre-create entries; date-based logs create the target on save.
    if (logId && !targetSlot?.entryId) {
      toast.error(SLOT_NOT_READY_MESSAGE);
      return;
    }

    startSavingTransition(async () => {
      const result = logId
        ? await duplicateLogEntryAction({
            logId,
            familyMemberId: selectedFamilyMemberId,
            sourceEntryId: duplicateSource.sourceEntryId,
            sourceRecipeId: duplicateSource.sourceRecipeId,
            targetDay: payload.targetDay,
            targetMealType: payload.targetMealType,
            ingredients: duplicateSource.ingredients,
          })
        : await upsertLogSlotForDateAction({
            familyMemberId: selectedFamilyMemberId,
            dateKey: payload.targetDay,
            mealType: payload.targetMealType,
            recipeId: duplicateSource.sourceRecipeId,
            planIdeaCustomName: duplicateSource.planIdeaCustomName,
            planSlotId: null,
            ingredients: duplicateSource.ingredients,
          });

      if (result.type === "error") {
        toast.error(result.message);
        return;
      }

      // Close modal before navigation so returning back does not reopen stale state.
      setDuplicateSource(null);
      setSelectedDayKey(payload.targetDay);
      setSelectedSlot(null);
      router.push(
        logId
          ? `${ROUTES.logView(logId)}?memberId=${selectedFamilyMemberId}&day=${payload.targetDay}`
          : `${ROUTES.log}?view=day&day=${payload.targetDay}&memberId=${selectedFamilyMemberId}`,
      );
      router.refresh();
      toast.success("Entry duplicated");
    });
  };

  const push = router.push;
  const navigateLog = useCallback(
    (
      params: Record<string, string>,
      options: { pageChange?: boolean; memberId?: string; optimistic?: () => void } = {},
    ) => {
      const { pageChange = false, memberId = optimisticMemberId, optimistic } = options;
      const search = new URLSearchParams(params);
      if (memberId) search.set("memberId", memberId);
      (pageChange ? startViewSwitch : startDayNavigation)(() => {
        // Optimistic values only live inside the transition that loads the page.
        optimistic?.();
        push(`${ROUTES.log}?${search}`);
      });
    },
    [push, optimisticMemberId],
  );

  const handleSelectDay = useCallback((dateKey: string) => {
    if (calendarNavigation) {
      navigateLog({ day: dateKey, view: viewMode }, { optimistic: () => setOptimisticDayKey(dateKey) });
      return;
    }
    setSelectedDayKey(dateKey);
    setSelectedSlot(null);
  }, [calendarNavigation, navigateLog, setOptimisticDayKey, viewMode]);

  const handleSelectSummaryRange = useCallback(
    (range: DateRangeValue) => {
      navigateLog(
        {
          view: "summary",
          day: optimisticDayKey ?? range.end,
          from: range.start,
          to: range.end,
        },
        { optimistic: () => setOptimisticRange({ start: range.start, end: range.end }) },
      );
    },
    [navigateLog, optimisticDayKey, setOptimisticRange],
  );

  const handleSelectPerson = useCallback(
    (memberId: string) => {
      if (memberId === optimisticMemberId) return;
      // Keep the view, day and Summary range; only the person changes.
      navigateLog(
        {
          view: viewMode,
          ...(optimisticDayKey ? { day: optimisticDayKey } : {}),
          ...(viewMode === "summary" ? { from: optimisticRange.start, to: optimisticRange.end } : {}),
        },
        { memberId, optimistic: () => setOptimisticMemberId(memberId) },
      );
    },
    [navigateLog, optimisticDayKey, optimisticMemberId, optimisticRange, setOptimisticMemberId, viewMode],
  );

  const handleViewModeChange = useCallback(
    (nextMode: LogViewMode) => {
      setViewMode(nextMode);
      if (!calendarNavigation) return;
      // Day shows the selected day's week; Summary loads its own range (default: last 7 days).
      navigateLog(
        { view: nextMode, ...(selectedDayKey ? { day: selectedDayKey } : {}) },
        { pageChange: true },
      );
    },
    [calendarNavigation, navigateLog, selectedDayKey],
  );

  const toolbarControls = useMemo<LogToolbarControls | null>(() => {
    if (!hideDayPersonInHeader || (viewMode === "day" && (!selectedDayKey || visibleDays.length === 0))) {
      return null;
    }

    return {
      viewSwitcher: calendarNavigation ? (
        <ViewTabs
          aria-label="Log view"
          value={viewMode}
          onValueChange={handleViewModeChange}
          options={LOG_VIEW_OPTIONS}
        />
      ) : (
        <Tabs
          value={viewMode}
          onValueChange={(value) => {
            if (value === "day" || value === "summary") {
              handleViewModeChange(value);
            }
          }}
          className="w-fit shrink-0"
        >
          <TabsList className="h-10 gap-[2px] shadow-xs" aria-label="Log view">
            <TabsTrigger value="day">Day</TabsTrigger>
            <TabsTrigger value="summary">Summary</TabsTrigger>
          </TabsList>
        </Tabs>
      ),
      filters: calendarNavigation ? (
        <LogNavigationControls
          view={viewMode}
          familyMembers={familyMembers}
          personId={optimisticMemberId ?? ""}
          onPersonChange={handleSelectPerson}
          dayKey={optimisticDayKey ?? toLogDateKey(new Date())}
          onDayChange={handleSelectDay}
          range={optimisticRange}
          onRangeChange={handleSelectSummaryRange}
        />
      ) : (
      <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
        <LogDayPersonToolbarControls
          days={visibleDays}
          selectedDayKey={selectedDayKey ?? ""}
          onSelectDay={handleSelectDay}
          familyMembers={familyMembers}
          showDaySelector={viewMode === "day"}
        />
        {viewMode === "summary" ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="shrink-0 print:hidden"
            aria-label="Print / Save PDF"
            disabled={isContentPending || isLogActionPending || reportDayCount === 0}
            onClick={() => window.print()}
          >
            <Printer />
          </Button>
        ) : null}
      </div>
      ),
      onEditPresets: () => setIsPresetsDialogOpen(true),
    };
  }, [
    calendarNavigation,
    familyMembers,
    hideDayPersonInHeader,
    handleSelectDay,
    handleSelectPerson,
    handleSelectSummaryRange,
    handleViewModeChange,
    optimisticDayKey,
    optimisticMemberId,
    optimisticRange,
    isContentPending,
    isLogActionPending,
    reportDayCount,
    selectedDayKey,
    viewMode,
    visibleDays,
  ]);

  const viewSwitcher = toolbarControls?.viewSwitcher;
  const isPrintDisabled = isContentPending || isLogActionPending || reportDayCount === 0;
  useEffect(() => {
    if (!calendarNavigation) return;
    // Date-based Log: Day/Summary is the header sub-bar and Summary's Print is a header action,
    // so the navigation row keeps its room on phones.
    setConfig({
      breadcrumbs: [{ label: "Log" }],
      actions:
        viewMode === "summary"
          ? [
              {
                id: "print",
                label: "Print / Save PDF",
                ariaLabel: "Print / Save PDF",
                icon: <Printer className="h-4 w-4" />,
                variant: "outline",
                size: "icon",
                disabled: isPrintDisabled,
                onClick: () => window.print(),
              },
            ]
          : [],
      subNav: viewSwitcher,
      autosave: true,
    });
    return () => clearConfig();
  }, [calendarNavigation, clearConfig, isPrintDisabled, setConfig, viewMode, viewSwitcher]);

  useEffect(() => {
    if (!onRegisterToolbarControls) return;
    onRegisterToolbarControls(toolbarControls);
    return () => onRegisterToolbarControls(null);
  }, [onRegisterToolbarControls, toolbarControls]);

  const handleAddDay = () => {
    if (!allowDayManagement) return;
    if (!logId) return;

    startAddDayTransition(async () => {
      const result = await appendNextLogDayAction({ logId });
      if (result.type === "date_conflict") {
        // Keep collision feedback explicit: hard-block without destructive override.
        toast.error(
          `Cannot add day. Date conflict: ${result.dates.join(", ")}`,
        );
        return;
      }
      if (result.type === "error") {
        toast.error(result.message);
        return;
      }

      const nextMemberId = selectedFamilyMemberId ?? "";
      const nextUrl = `${ROUTES.logView(logId)}?memberId=${nextMemberId}&day=${result.dateKey}`;
      router.push(nextUrl);
      router.refresh();
    });
  };

  const handleRemoveDay = (dateKey: string) => {
    if (!allowDayManagement) return;
    if (!logId) return;
    startRemoveDayTransition(async () => {
      const result = await removeLogDayAction({ logId, dateKey });
      if (result.type === "error") {
        toast.error(result.message);
        return;
      }
      if (result.type === "impact_warning") {
        setRemoveDayWarning({ dateKey, ...result });
        return;
      }
      const nextMemberId = selectedFamilyMemberId ?? "";
      router.push(
        result.nextDayKey
          ? `${ROUTES.logView(logId)}?memberId=${nextMemberId}&day=${result.nextDayKey}`
          : `${ROUTES.logView(logId)}?memberId=${nextMemberId}`,
      );
      router.refresh();
    });
  };

  const removeDayDialogWarning =
    removeDayWarning == null
      ? null
      : removeDayWarning.impactedLogMealsCount === 0 &&
          removeDayWarning.impactedPlanMealsCount === 0 &&
          removeDayWarning.impactedPresetConsumptionsCount === 0
        ? null
        : {
            impactedLogMealsCount: removeDayWarning.impactedLogMealsCount,
            impactedPlanMealsCount: removeDayWarning.impactedPlanMealsCount,
            impactedPresetConsumptionsCount: removeDayWarning.impactedPresetConsumptionsCount,
          };

  const handleRemoveDayDialogOpenChange = (open: boolean) => {
    if (!open) setRemoveDayWarning(null);
  };

  const handleConfirmRemoveDay = () => {
    if (!removeDayWarning || !logId) {
      return;
    }

    const warningSnapshot = removeDayWarning;
    startRemoveDayTransition(async () => {
      const forcedResult = await removeLogDayAction({
        logId,
        dateKey: warningSnapshot.dateKey,
        force: true,
      });
      if (forcedResult.type === "error") {
        toast.error(forcedResult.message);
        return;
      }

      const nextMemberId = selectedFamilyMemberId ?? "";
      if (forcedResult.type === "success" && forcedResult.nextDayKey) {
        router.push(
          `${ROUTES.logView(logId)}?memberId=${nextMemberId}&day=${forcedResult.nextDayKey}`,
        );
      } else {
        router.push(`${ROUTES.logView(logId)}?memberId=${nextMemberId}`);
      }

      setRemoveDayWarning(null);
      router.refresh();
    });
  };

  const activeDay = visibleDays.find((d) => d.dateKey === selectedDayKey) ?? null;
  const editorSlot =
    activeDay && selectedSlot?.dayKey === activeDay.dateKey
      ? selectedSlot
      : null;

  if (visibleDays.length === 0) {
    return (
      <div className="data-[pending=true]:animate-pulse" data-pending={isContentPending}>
        <EmptyState
          size="page"
          icon={CalendarSearch}
          title="No entries in this range"
          description="Pick another date range or person."
        />
      </div>
    );
  }

  return (
    <DndContext
      sensors={selectedFamilyMemberId ? mealSensors : sensors}
      // Vertical auto-scroll only: sideways would scroll the phone pool under the finger mid-drag.
      autoScroll={{ threshold: { x: 0, y: 0.2 } }}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setDraggedPoolItem(null)}
    >
      <div className="space-y-8">
      {/* Outside the busy region below: the arrows stay tappable and still while the next day loads. */}
      {calendarNavigation && toolbarControls && !onRegisterToolbarControls ? (
        <div className="print:hidden">{toolbarControls.filters}</div>
      ) : null}
      <section
        className="space-y-8 data-[pending=true]:animate-pulse"
        data-pending={isContentPending}
        // Block clicks and keyboard input while a change is in flight; the pulse shows it is working.
        inert={isContentPending || isSwitchingView}
        aria-busy={isContentPending || isSwitchingView}
      >
        {!calendarNavigation && toolbarControls && !onRegisterToolbarControls ? (
          <div className="flex min-w-0 flex-col items-start justify-between gap-2 print:hidden sm:flex-row-reverse sm:flex-wrap sm:items-center">
            {toolbarControls.viewSwitcher}
            {toolbarControls.filters}
          </div>
        ) : null}
        <LogRemoveDayAlertDialog
          open={removeDayWarning != null}
          warning={removeDayDialogWarning}
          onOpenChange={handleRemoveDayDialogOpenChange}
          onConfirm={handleConfirmRemoveDay}
        />
        <LogDuplicateEntryDialog
          open={duplicateSource != null}
          availableDateKeys={visibleDays.map((day) => day.dateKey)}
          defaultDateKey={activeDay?.dateKey ?? selectedDayKey}
          isSubmitting={isSaving}
          onOpenChange={(open) => {
            if (!open) {
              setDuplicateSource(null);
            }
          }}
          onSubmit={handleDuplicateEntry}
        />
        <LogPresetsDialog
          open={isPresetsDialogOpen}
          onOpenChange={setIsPresetsDialogOpen}
          presets={presets}
          ingredientOptions={ingredientOptions}
          onPresetsChange={setPresets}
          onPresetCreated={(preset) => extras.addToSelection(preset.id)}
          onPresetDeleted={extras.markDeleted}
        />
        {isSwitchingView ? <LogPageSkeleton showToolbar={false} /> : null}
        <div hidden={isSwitchingView} className="space-y-8">
        {viewMode === "summary" ? (
          <LogPlanSummary
            days={visibleDays}
            excludedDayKeys={excludedDayKeys}
            onExcludedDayKeysChange={setExcludedDayKeys}
            disabled={isContentPending || isLogActionPending}
          />
        ) : null}
        {/* Keep editor drafts and their effects mounted while reviewing statistics. */}
        <div hidden={viewMode !== "day"}>
        {activeDay ? (
          <LogActiveDayView
            familyMemberId={selectedFamilyMemberId}
            day={activeDay}
            days={visibleDays}
            familyMembers={familyMembers}
            groupedPlannerPool={groupedPlannerPool}
            hasPlan={hasPlan}
            editorSlot={editorSlot}
            ingredientOptions={ingredientOptions}
            ingredientFormDependencies={ingredientFormDependencies}
            presets={presets}
            extrasChips={extras.chips}
            extrasSelection={extras.selection}
            extrasSummaries={extrasSummaries}
            recipeOptions={recipeOptions}
            isSaving={isSaving || isAddingDay || isRemovingDay}
            isAddingDay={isAddingDay}
            isRemovingDay={isRemovingDay}
            logId={logId}
            showDayControls={!hideDayPersonInHeader || allowDayManagement}
            showDayManagementActions={allowDayManagement}
            hideDayPersonInHeader={hideDayPersonInHeader}
            showPageHeader={false}
            onSelectDay={handleSelectDay}
            onAddDay={handleAddDay}
            onRemoveDay={() => handleRemoveDay(activeDay.dateKey)}
            onEmptySlotClick={(slot) => selectEmptySlot(activeDay, slot)}
            onRecipeClick={(slot, recipe) =>
              selectRecipeSlot(activeDay, slot, recipe)
            }
            onRecipeRemove={handleRemovePlacedRecipe}
            onMealRemove={handleRemovePlacedRecipe}
            onRecipeCopy={(_slot, recipe) => handleOpenDuplicateDialog(recipe)}
            onSelectedRecipeIdChange={handleSelectedRecipeChange}
            onSave={handleSlotSave}
            onExtrasStep={extras.step}
            onExtrasSelectionChange={extras.changeSelection}
            onManagePresets={() => setIsPresetsDialogOpen(true)}
          />
        ) : null}
        </div>
        </div>
      </section>
      </div>
      <DragOverlay dropAnimation={null}>
        {draggedPoolItem ? (
          <LogPlannerPoolCardView item={draggedPoolItem} className="cursor-grabbing" />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

export { LogDayViewController as LogDayView };
