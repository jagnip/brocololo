"use client";

import { EmptyState } from "@/components/empty-state";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Copy, CookingPot, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { duplicateLogMealAction, removeLogMealAction, saveLogMealAction } from "@/actions/log-actions";
import {
  createIngredientInlineAction,
  getIngredientForEditAction,
  promoteLogOnlyIngredientAction,
  updateLogOnlyIngredientAction,
} from "@/actions/ingredient-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { TaskPanel, TaskPanelSection } from "@/components/task-panel";
import { useIsMobile } from "@/hooks/use-mobile";
import { RecipeImagePlaceholder } from "@/components/recipes/recipe-image-placeholder";
import { ingredientsToLogIngredientOptions } from "@/lib/ingredients/to-log-ingredient-options";
import type { LogOnlyIngredientFormValues } from "@/lib/validations/ingredient";
import type { LogDayData, LogRecipeCardData, LogSlotData } from "@/lib/log/view-model";
import { parseMealOptionId, toRepositoryMealOptionId, type LogMealSelectorOption } from "@/lib/log/meal-selector-options";
import { cn } from "@/lib/utils";
import { LogDuplicateEntryDialog } from "./log-duplicate-entry-dialog";
import { getLogIngredientRowError, LogIngredientRows, type LogIngredientEditorRow, type LogIngredientOption } from "./log-ingredient-rows";
import { LogSlotDropZone } from "./log-slot-drop-zone";
import {
  LogIngredientDialog,
  type IngredientDialogTarget,
  type IngredientDraft,
  type IngredientFormDeps,
} from "./log-ingredient-dialog";
import { useLogVisualViewport } from "./use-log-visual-viewport";

type Draft = {
  mealId?: string;
  kind: "RECIPE" | "CUSTOM";
  sourceRecipeId: string | null;
  planSlotId: string | null;
  name: string;
  title: string;
  rows: LogIngredientEditorRow[];
};

/** The open panel: a new meal (no `draft.mealId`) or a logged one, always the same editor. */
type Selection = { slot: LogSlotData; draft: Draft } | null;

/** Value of the Meal field's option for a custom meal's own name. */
const CUSTOM_NAME_VALUE = "custom-name";

type EditorSave = {
  kind: Draft["kind"];
  sourceRecipeId: string | null;
  name: string;
  rows: LogIngredientEditorRow[];
  staged: Map<string, IngredientDraft>;
  /** What the logged card shows, so it can appear before the refreshed data arrives. */
  preview: { macros: Macros; ingredients: NonNullable<LogRecipeCardData["ingredients"]> };
};
type EditorStatus = { blocked: boolean };
type Macros = { calories: number; fats: number; carbs: number; proteins: number };
type PendingMeal = { mealType: LogSlotData["mealType"]; meal: LogRecipeCardData };

const MACRO_KEYS = [
  ["calories", "kcal"],
  ["fats", "g fat"],
  ["carbs", "g carbs"],
  ["proteins", "g protein"],
] as const;


/** `crypto.randomUUID` only exists on HTTPS or localhost; a phone on the LAN dev server has neither. */
function rowKey() {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `row-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function defaultCustomName(label: string) {
  return `Custom ${label.toLowerCase()}`;
}

function formatMacro(key: keyof Macros, value: number) {
  return key === "calories" ? value.toFixed(0) : value.toFixed(1);
}

/** Row comparison without the client-only keys, so a refreshed draft with new keys reads as unchanged. */
function comparableRows(rows: LogIngredientEditorRow[]) {
  return JSON.stringify(rows.map(({ ingredientId, unitId, amount }) => ({ ingredientId, unitId, amount })));
}

function draftFromMeal(slot: LogSlotData, meal: LogRecipeCardData & { entryRecipeId: string }): Draft {
  return {
    mealId: meal.entryRecipeId,
    kind: meal.cardKind === "custom" ? "CUSTOM" : "RECIPE",
    sourceRecipeId: meal.sourceRecipeId,
    planSlotId: meal.planSlotId ?? null,
    name: meal.cardKind === "custom" && meal.title !== defaultCustomName(slot.label) ? meal.title : "",
    title: meal.title,
    rows: (meal.ingredients ?? []).map((row) => ({
      key: rowKey(),
      ingredientId: row.ingredientId,
      unitId: row.unitId,
      amount: row.amount,
    })),
  };
}

/** The day with just-saved meals laid over it: replaces a meal of the same id, or appends to its slot. */
function withPendingMeals(day: LogDayData, pending: PendingMeal[]): LogDayData {
  if (pending.length === 0) return day;
  return {
    ...day,
    slots: day.slots.map((slot) => {
      const kept = slot.recipes.flatMap((meal) => {
        const saved = pending.find((item) => item.meal.entryRecipeId === meal.entryRecipeId);
        if (!saved) return [meal];
        return saved.mealType === slot.mealType ? [saved.meal] : [];
      });
      const added = pending
        .filter((item) => item.mealType === slot.mealType && !slot.recipes.some((meal) => meal.entryRecipeId === item.meal.entryRecipeId))
        .map((item) => item.meal);
      return { ...slot, recipes: [...kept, ...added] };
    }),
  };
}

function findMeal(day: LogDayData, mealId: string) {
  for (const slot of day.slots) {
    const meal = slot.recipes.find((item) => item.entryRecipeId === mealId);
    if (meal) return { slot, meal: meal as LogRecipeCardData & { entryRecipeId: string } };
  }
  return null;
}

/** A meal inside a slot. Draggable between slots; Enter or a click opens it in the editor. */
function MealRow({
  meal,
  selected,
  onOpen,
  onRemove,
  onDuplicate,
}: {
  meal: LogRecipeCardData;
  selected: boolean;
  onOpen: () => void;
  onRemove: () => void;
  onDuplicate: () => void;
}) {
  const { setNodeRef, attributes, listeners, transform, isDragging } = useDraggable({
    id: `meal-${meal.id}`,
    data: { type: "log-meal", mealId: meal.entryRecipeId },
    disabled: !meal.entryRecipeId,
  });
  const kcal = `${meal.calories.toFixed(0)} kcal`;
  return (
    <li>
      <Card
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        role="button"
        tabIndex={0}
        aria-pressed={selected}
        aria-label={`${meal.title}, ${kcal}`}
        style={{ transform: CSS.Translate.toString(transform), opacity: isDragging ? 0.5 : 1 }}
        className={cn(
          "group/row cursor-grab gap-0 overflow-hidden rounded-md py-0 shadow-none outline-none transition-colors active:cursor-grabbing",
          // Long press drags: keep page scroll, and stop iOS selecting text or showing the callout.
          "touch-manipulation select-none [-webkit-touch-callout:none]",
          "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
          selected ? "border-primary bg-accent/50" : "hover:bg-muted/40 focus-within:bg-muted/40",
        )}
        onClick={onOpen}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          // Enter opens the meal; other keys go to the drag sensor.
          if (event.key === "Enter" && !isDragging) {
            event.preventDefault();
            onOpen();
          } else {
            listeners?.onKeyDown?.(event);
          }
        }}
      >
        <div className="flex min-h-14 min-w-0 items-center gap-item p-nest">
          <span className="relative size-8 shrink-0 overflow-hidden rounded-sm">
            {meal.imageUrl && meal.cardKind !== "custom" ? (
              <Image src={meal.imageUrl} alt="" width={32} height={32} className="size-8 object-cover" />
            ) : (
              <RecipeImagePlaceholder showLabel={false} variant="custom-meal" />
            )}
          </span>
          <span className="min-w-0 flex-1 truncate type-title" title={meal.title}>
            {meal.title}
          </span>
          {/*
            Phone-sized or touch: actions always (kcal is in the slot badges).
            `sm`+ with a mouse: kcal, swapped for the actions on hover or keyboard focus only
            (not mouse focus, which would leave them stuck open after a click).
          */}
          <span className="hidden shrink-0 type-caption tabular-nums text-muted-foreground sm:pointer-fine:inline sm:pointer-fine:group-hover/row:hidden sm:pointer-fine:group-focus-visible/row:hidden sm:pointer-fine:group-has-[:focus-visible]/row:hidden">
            {kcal}
          </span>
          <div
            className="flex shrink-0 items-center gap-tight sm:pointer-fine:hidden sm:pointer-fine:group-hover/row:flex sm:pointer-fine:group-focus-visible/row:flex sm:pointer-fine:group-has-[:focus-visible]/row:flex"
            // Actions own their pointer events so they never start a drag or open the meal.
            onPointerDown={(event) => event.stopPropagation()}
          >
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="text-muted-foreground hover:text-foreground"
              aria-label={`Duplicate ${meal.title}`}
              onClick={(event) => {
                event.stopPropagation();
                onDuplicate();
              }}
            >
              <Copy className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="text-muted-foreground hover:text-destructive"
              aria-label={`Remove ${meal.title}`}
              onClick={(event) => {
                event.stopPropagation();
                onRemove();
              }}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
      </Card>
    </li>
  );
}

/** One card per slot: title with Add, live macro totals, then its meals or the empty drop target. */
function SlotCard({
  slot,
  totals,
  isActive,
  selectedMealId,
  onAdd,
  onOpenMeal,
  onDuplicateMeal,
  onRemoveMeal,
}: {
  slot: LogSlotData;
  totals: Macros;
  isActive: boolean;
  selectedMealId: string | null;
  onAdd: () => void;
  onOpenMeal: (meal: LogRecipeCardData) => void;
  onDuplicateMeal: (meal: LogRecipeCardData) => void;
  onRemoveMeal: (meal: LogRecipeCardData) => void;
}) {
  const slotLabel = slot.label.toLowerCase();
  return (
    <Card
      data-active={isActive ? "true" : undefined}
      className={cn(
        "h-full gap-block rounded-lg px-card-x py-card-y shadow-none transition-colors",
        isActive ? "border-primary bg-accent/50" : "border-border bg-card",
      )}
    >
      {/* Heading row: title and Add share one centre line; totals sit directly under the title. */}
      <div className="flex min-w-0 flex-col gap-cozy">
        <div className="flex min-w-0 items-center justify-between gap-item">
          <h3 className="min-w-0 truncate type-h3">{slot.label}</h3>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            aria-label={`Add to ${slotLabel}`}
            onClick={onAdd}
          >
            Add
          </Button>
        </div>
        <div className="flex min-w-0 flex-wrap gap-item">
          {MACRO_KEYS.map(([key, unit]) => (
            <Badge key={key} variant="outline" className="tabular-nums">
              {formatMacro(key, totals[key])}
              {key === "calories" ? " " : ""}
              {unit}
            </Badge>
          ))}
        </div>
      </div>
      {slot.recipes.length > 0 ? (
        <ul className="space-y-item">
          {slot.recipes.map((meal) => (
            <MealRow
              key={meal.id}
              meal={meal}
              selected={meal.entryRecipeId != null && meal.entryRecipeId === selectedMealId}
              onOpen={() => onOpenMeal(meal)}
              onDuplicate={() => onDuplicateMeal(meal)}
              onRemove={() => onRemoveMeal(meal)}
            />
          ))}
        </ul>
      ) : (
        // Existing empty-slot language: dashed area, plus circle, "Drag to add".
        <button
          type="button"
          className="flex min-h-0 flex-1 flex-col items-center justify-center gap-item rounded-md border border-dashed border-border p-nest text-center outline-none transition-colors hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          onClick={onAdd}
          aria-label={`Add ${slotLabel} entry`}
        >
          <span
            className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground"
            aria-hidden
          >
            <Plus className="size-3" />
          </span>
          <span className="type-caption text-muted-foreground">Drag to add</span>
        </button>
      )}
    </Card>
  );
}

function MealEditor({
  draft,
  label,
  recipeOptions,
  options,
  excludedIds,
  ingredientForm,
  viewport,
  touch,
  saveRef,
  onStatusChange,
  onSave,
}: {
  draft: Draft;
  label: string;
  recipeOptions: LogMealSelectorOption[];
  options: LogIngredientOption[];
  excludedIds: ReadonlySet<string>;
  ingredientForm?: IngredientFormDeps;
  viewport?: { height: number; bottomInset: number } | null;
  /** Phone: the keyboard only follows focus that starts inside a tap, so some taps focus a hidden input first. */
  touch: boolean;
  /** Set to the editor's save, for the panel footer's primary action. */
  saveRef: { current: (() => void) | null };
  onStatusChange: (status: EditorStatus) => void;
  onSave: (value: EditorSave) => void;
}) {
  const [kind, setKind] = useState(draft.kind);
  const [recipeId, setRecipeId] = useState(draft.sourceRecipeId);
  const [name, setName] = useState(draft.name);
  const [rows, setRows] = useState(draft.rows);
  const [showErrors, setShowErrors] = useState(false);
  const [extraOptions, setExtraOptions] = useState<LogIngredientOption[]>([]);
  const [staged, setStaged] = useState(new Map<string, IngredientDraft>());
  const [dialog, setDialog] = useState<{ rowKey: string | null; target: IngredientDialogTarget } | null>(null);
  const [autoOpenRowKey, setAutoOpenRowKey] = useState<string | null>(null);
  const focusProxyRef = useRef<HTMLInputElement>(null);
  const [promotedIds, setPromotedIds] = useState(new Set<string>());
  const [ingredientSaving, startIngredientSaving] = useTransition();
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);

  // Adding a row, or picking its ingredient, lands below the fold: scroll the panel body to the end so
  // Add ingredient stays in view for the next one. Not on first render. scrollIntoView walks every
  // scrolling ancestor and iOS Safari drops it inside the fixed sheet, so scroll the one container.
  const filledCount = rows.filter((row) => row.ingredientId).length;
  const previousCounts = useRef({ rows: rows.length, filled: filledCount });
  useEffect(() => {
    const previous = previousCounts.current;
    previousCounts.current = { rows: rows.length, filled: filledCount };
    if (rows.length <= previous.rows && filledCount <= previous.filled) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scrollToEnd = () => {
      let scroller = rootRef.current?.parentElement ?? null;
      while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
      scroller?.scrollTo({ top: scroller.scrollHeight, behavior: reduceMotion ? "auto" : "smooth" });
    };
    const frame = requestAnimationFrame(scrollToEnd);
    // The keyboard resizes the visible area after focus, so scroll again once it settles.
    const settled = window.setTimeout(scrollToEnd, 350);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settled);
    };
  }, [rows.length, filledCount]);

  const allOptions = [
    ...options.filter((option) => !extraOptions.some((extra) => extra.id === option.id)),
    ...extraOptions,
  ];
  const hiddenIds = new Set([...excludedIds, ...staged.keys()].filter((id) => !promotedIds.has(id)));

  const setOption = (option: LogIngredientOption) =>
    setExtraOptions((current) => [...current.filter((item) => item.id !== option.id), option]);

  /** Puts a freshly created ingredient into the row that asked for it, on its default unit. */
  const fillRow = (key: string, option: LogIngredientOption) => {
    setOption(option);
    setRows((current) =>
      current.map((row) =>
        row.key === key ? { ...row, ingredientId: option.id, unitId: option.defaultUnitId } : row,
      ),
    );
  };

  /** Applies an updated ingredient to its rows; a unit it no longer offers converts to grams. */
  const updateIngredientRows = (id: string, option: LogIngredientOption, gramsUnitId: string) => {
    const previous = allOptions.find((item) => item.id === id);
    setOption(option);
    setRows((current) =>
      current.map((row) => {
        if (row.ingredientId !== id) return row;
        if (option.unitConversions.some((unit) => unit.unitId === row.unitId)) {
          return { ...row, ingredientId: option.id };
        }
        const gramsPerUnit =
          previous?.unitConversions.find((unit) => unit.unitId === row.unitId)?.gramsPerUnit ?? 1;
        return {
          ...row,
          ingredientId: option.id,
          unitId: gramsUnitId,
          amount: row.amount == null ? null : row.amount * gramsPerUnit,
        };
      }),
    );
  };

  const toDialogIngredient = (option: LogIngredientOption) => ({
    id: option.id,
    name: option.name,
    calories: option.calories,
    fats: option.fats,
    carbs: option.carbs,
    proteins: option.proteins,
  });

  const logOnlyOption = (id: string, values: IngredientDraft): LogIngredientOption => ({
    id,
    name: values.name,
    brand: null,
    descriptor: "log only",
    category: null,
    calories: Number(values.calories),
    fats: Number(values.fats),
    carbs: Number(values.carbs),
    proteins: Number(values.proteins),
    defaultUnitId: ingredientForm?.gramsUnitId ?? null,
    unitConversions: (ingredientForm?.units ?? [])
      .filter((unit) => unit.name === "g" || unit.name === "ml")
      .map((unit) => ({ unitId: unit.id, unitName: unit.name, unitNamePlural: unit.namePlural, gramsPerUnit: 1 })),
  });

  const macros = rows.reduce<Macros>(
    (total, row) => {
      const ingredient = allOptions.find((item) => item.id === row.ingredientId);
      const unit = ingredient?.unitConversions.find((item) => item.unitId === row.unitId);
      if (!ingredient || !unit || row.amount == null) return total;
      const factor = (row.amount * unit.gramsPerUnit) / 100;
      return {
        calories: total.calories + ingredient.calories * factor,
        fats: total.fats + ingredient.fats * factor,
        carbs: total.carbs + ingredient.carbs * factor,
        proteins: total.proteins + ingredient.proteins * factor,
      };
    },
    { calories: 0, fats: 0, carbs: 0, proteins: 0 },
  );

  const changed =
    !draft.mealId ||
    kind !== draft.kind ||
    recipeId !== draft.sourceRecipeId ||
    name.trim() !== draft.name.trim() ||
    comparableRows(rows) !== comparableRows(draft.rows);

  const handleSave = () => {
    if (rows.some((row) => getLogIngredientRowError(row) != null)) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    const ingredients = rows.flatMap((row) => {
      const ingredient = allOptions.find((item) => item.id === row.ingredientId);
      const unit = ingredient?.unitConversions.find((item) => item.unitId === row.unitId);
      if (!ingredient || !unit || row.amount == null || row.amount <= 0) return [];
      return [{
        ingredientId: ingredient.id,
        ingredientName: ingredient.name,
        source: ingredient.logOnly || staged.has(ingredient.id) ? ("log-only" as const) : ("catalog" as const),
        unitId: unit.unitId,
        unitName: unit.unitName,
        amount: row.amount,
      }];
    });
    onSave({ kind, sourceRecipeId: recipeId, name, rows, staged, preview: { macros, ingredients } });
  };

  // The footer's primary action calls the latest save, and needs to know when it must wait.
  useEffect(() => {
    saveRef.current = handleSave;
  });
  const blocked = ingredientSaving || !changed;
  useEffect(() => {
    onStatusChange({ blocked });
  }, [blocked, onStatusChange]);

  // Picking a recipe replaces the rows; clearing the field keeps them as an unnamed custom meal.
  const applyRecipe = (option: LogMealSelectorOption) => {
    const parsed = parseMealOptionId(option.id);
    if (parsed?.kind !== "repository") return;
    setKind("RECIPE");
    setRecipeId(parsed.recipeId);
    setName("");
    setRows(option.initialRows.map((row) => ({ key: rowKey(), ...row })));
  };
  const nameMeal = (typedName: string) => {
    setKind("CUSTOM");
    setRecipeId(null);
    setName(typedName.trim());
  };

  const repositoryRecipes = recipeOptions.filter((option) => option.kind === "repository");
  const currentRecipeValue = kind === "RECIPE" && recipeId ? toRepositoryMealOptionId(recipeId) : null;
  const mealFieldOptions = [
    ...repositoryRecipes.map((option) => ({ value: option.id, label: option.name })),
    // A logged recipe that is no longer offered (archived) still shows by its saved title.
    ...(currentRecipeValue && !repositoryRecipes.some((option) => option.id === currentRecipeValue)
      ? [{ value: currentRecipeValue, label: draft.title }]
      : []),
    ...(kind === "CUSTOM" && name.trim() ? [{ value: CUSTOM_NAME_VALUE, label: name.trim(), detailsText: "Custom meal" }] : []),
  ];

  /**
   * The new row's ingredient search opens and takes focus, ready to type. iOS only raises the keyboard
   * for focus that happens inside the tap, so focus a hidden input now; the search takes over after.
   */
  const addIngredientRow = () => {
    const key = rowKey();
    if (touch) focusProxyRef.current?.focus({ preventScroll: true });
    setRows((current) => [...current, { key, ingredientId: null, unitId: null, amount: null }]);
    setAutoOpenRowKey(key);
  };

  const openIngredientEdit = (id: string) => {
    const option = allOptions.find((item) => item.id === id);
    if (!option) return;
    if (hiddenIds.has(id)) {
      setDialog({ rowKey: null, target: { mode: "edit", ingredient: toDialogIngredient(option) } });
      return;
    }
    startIngredientSaving(async () => {
      try {
        const result = await getIngredientForEditAction(id);
        if (result.type === "error") toast.error(result.message);
        else setDialog({ rowKey: null, target: { mode: "catalog-edit", ingredient: result.ingredient } });
      } catch {
        toast.error("Couldn't load ingredient. Try again.");
      }
    });
  };

  return (
    <div ref={rootRef}>
      <TaskPanelSection separated className="space-y-2 text-left">
        <Label optional>Meal</Label>
        <SearchableSelect
          className="w-full"
          aria-label="Meal"
          options={mealFieldOptions}
          value={currentRecipeValue ?? (kind === "CUSTOM" && name.trim() ? CUSTOM_NAME_VALUE : null)}
          placeholder={defaultCustomName(label)}
          searchPlaceholder="Search recipes or type a name…"
          emptyLabel="No recipe found"
          clearLabel="Clear meal"
          createOptionLabel={(term) => `Name it "${term}"`}
          onCreateOption={nameMeal}
          onValueChange={(value) => {
            if (value === CUSTOM_NAME_VALUE || value === currentRecipeValue) return;
            if (!value) {
              setKind("CUSTOM");
              setRecipeId(null);
              setName("");
              return;
            }
            const picked = repositoryRecipes.find((option) => option.id === value);
            if (picked) applyRecipe(picked);
          }}
        />
        <p className="type-caption text-muted-foreground">Pick a recipe to replace ingredients below.</p>
      </TaskPanelSection>

      <TaskPanelSection separated>
        <div className="flex flex-wrap gap-item">
          {MACRO_KEYS.map(([key, unit]) => (
            <Badge key={key} variant="default">
              {formatMacro(key, macros[key])}
              {key === "calories" ? " " : ""}
              {unit}
            </Badge>
          ))}
        </div>
      </TaskPanelSection>

      <TaskPanelSection className={cn("flex flex-col", rows.length > 0 && "gap-block")}>
        {rows.length > 0 ? (
          <LogIngredientRows
            rows={rows}
            ingredientOptions={allOptions}
            autoOpenRowKey={autoOpenRowKey}
            searchExcludedIds={hiddenIds}
            onChange={setRows}
            rowError={showErrors ? getLogIngredientRowError : undefined}
            onCreateIngredient={
              ingredientForm
                ? (key, typedName) => {
                    // Tapping Create opens a dialog that focuses calories; on iOS the keyboard only follows
                    // focus that starts inside the tap, so focus the hidden input now and let the dialog take over.
                    if (touch) focusProxyRef.current?.focus({ preventScroll: true });
                    setDialog({ rowKey: key, target: { mode: "create", initialName: typedName } });
                  }
                : undefined
            }
            onEditIngredient={ingredientForm ? openIngredientEdit : undefined}
          />
        ) : (
          <div className="mb-4">
            <EmptyState
              size="inline"
              icon={CookingPot}
              title="No ingredients yet"
              description="Add what went into this meal to count its nutrition."
            />
          </div>
        )}
        {/* Adding to the content stays in the body; the primary action is in the panel footer. */}
        <Button type="button" variant="outline" className="w-full sm:w-auto sm:self-start" onClick={addIngredientRow}>
          Add ingredient
        </Button>
      </TaskPanelSection>

      <input
        ref={focusProxyRef}
        aria-hidden
        tabIndex={-1}
        className="pointer-events-none fixed left-0 top-0 size-px text-base opacity-0"
      />

      {ingredientForm ? (
        <LogIngredientDialog
          target={dialog?.target ?? null}
          deps={ingredientForm}
          maxHeight={viewport?.height}
          centerY={viewport ? window.innerHeight - viewport.bottomInset - viewport.height / 2 : undefined}
          pending={ingredientSaving}
          onClose={() => setDialog(null)}
          onCatalogUpdated={(ingredient) => {
            updateIngredientRows(
              ingredient.id,
              ingredientsToLogIngredientOptions([ingredient])[0],
              ingredientForm.gramsUnitId,
            );
            router.refresh();
            toast.success("Ingredient updated");
          }}
          onSubmitLogOnly={(values) => {
            if (!dialog) return;
            const id = dialog.target.mode === "edit" ? dialog.target.ingredient.id : `draft-${rowKey()}`;
            // New (or still unsaved) log-only ingredients are staged and created with the meal.
            if (dialog.target.mode === "create" || staged.has(id)) {
              setStaged((current) => new Map(current).set(id, values));
              const option = logOnlyOption(id, values);
              if (dialog.rowKey) fillRow(dialog.rowKey, option);
              else setOption(option);
              setDialog(null);
              return;
            }
            return new Promise<void>((resolve) =>
              startIngredientSaving(async () => {
                try {
                  const payload: LogOnlyIngredientFormValues = {
                    name: values.name,
                    calories: Number(values.calories),
                    fats: Number(values.fats),
                    carbs: Number(values.carbs),
                    proteins: Number(values.proteins),
                  };
                  const result = await updateLogOnlyIngredientAction(id, payload);
                  if (result.type === "error") {
                    toast.error(result.message);
                    return;
                  }
                  setOption(logOnlyOption(id, values));
                  setDialog(null);
                  router.refresh();
                  toast.success("Ingredient updated");
                } catch {
                  toast.error("Couldn't update ingredient. Try again.");
                } finally {
                  resolve();
                }
              }),
            );
          }}
          onSubmitCatalog={(values) => {
            if (!dialog) return;
            return new Promise<void>((resolve) =>
              startIngredientSaving(async () => {
                try {
                  const id = dialog.target.mode === "edit" ? dialog.target.ingredient.id : null;
                  const promoting = id != null && !staged.has(id);
                  const result = promoting
                    ? await promoteLogOnlyIngredientAction(id, values)
                    : await createIngredientInlineAction(values);
                  if (result.type === "error") {
                    toast.error(result.message);
                    return;
                  }
                  const option = ingredientsToLogIngredientOptions([result.ingredient])[0];
                  if (promoting) setPromotedIds((current) => new Set(current).add(id));
                  if (dialog.rowKey) fillRow(dialog.rowKey, option);
                  else if (id) {
                    updateIngredientRows(id, option, ingredientForm.gramsUnitId);
                    setStaged((current) => {
                      const next = new Map(current);
                      next.delete(id);
                      return next;
                    });
                  }
                  setDialog(null);
                  router.refresh();
                  toast.success("Ingredient saved");
                } catch {
                  toast.error("Couldn't save ingredient. Try again.");
                } finally {
                  resolve();
                }
              }),
            );
          }}
        />
      ) : null}
    </div>
  );
}

export function LogMealsPanel({
  day: serverDay,
  days,
  familyMemberId,
  recipeOptions,
  ingredientOptions,
  ingredientForm,
  onMealRemove,
}: {
  day: LogDayData;
  days: LogDayData[];
  familyMemberId: string;
  recipeOptions: LogMealSelectorOption[];
  ingredientOptions: LogIngredientOption[];
  ingredientForm?: IngredientFormDeps;
  onMealRemove?: (slot: LogSlotData, meal: LogRecipeCardData) => void;
}) {
  const router = useRouter();
  const [storedSelection, setSelection] = useState<Selection>(null);
  const [duplicateId, setDuplicateId] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const [editorStatus, setEditorStatus] = useState<EditorStatus>({ blocked: false });
  // Saved meals shown until the refreshed day arrives, which takes a few seconds.
  const [pending, setPending] = useState<PendingMeal[]>([]);
  const editorSaveRef = useRef<(() => void) | null>(null);
  const viewport = useLogVisualViewport();
  const belowSm = useIsMobile();

  useEffect(() => {
    setSelection(null);
  }, [serverDay.dateKey, familyMemberId]);

  // New data from the server replaces what was shown in the meantime.
  useEffect(() => {
    setPending([]);
  }, [serverDay]);

  const day = withPendingMeals(serverDay, pending);

  // A selected meal follows its refreshed slot (e.g. after a drag), keeping the open draft.
  const selection: Selection =
    storedSelection?.draft.mealId
      ? {
          ...storedSelection,
          slot: findMeal(day, storedSelection.draft.mealId)?.slot ?? storedSelection.slot,
        }
      : storedSelection;

  const excludedIds = new Set([
    ...ingredientOptions.filter((item) => item.logOnly).map((item) => item.id),
    ...day.slots.flatMap((slot) =>
      slot.recipes.flatMap((meal) =>
        (meal.ingredients ?? []).flatMap((row) =>
          row.source === "log-only" && row.ingredientId ? [row.ingredientId] : [],
        ),
      ),
    ),
  ]);

  const selectedMealId = selection?.draft.mealId ?? null;
  const activeMealType = selection && !selection.draft.mealId ? selection.slot.mealType : null;

  /** What is logged in a slot. An open draft doesn't count until its primary action. */
  const slotTotals = (slot: LogSlotData): Macros => {
    const totals = { calories: 0, fats: 0, carbs: 0, proteins: 0 };
    for (const [key] of MACRO_KEYS) totals[key] = slot.recipes.reduce((sum, meal) => sum + meal[key], 0);
    return totals;
  };

  /** Add opens the editor on an empty custom meal; nothing is logged until its primary action. */
  const openAdd = (slot: LogSlotData) => {
    setEditorStatus({ blocked: false });
    setSelection({
      slot,
      draft: { kind: "CUSTOM", sourceRecipeId: null, planSlotId: null, name: "", title: defaultCustomName(slot.label), rows: [] },
    });
  };

  const openMeal = (slot: LogSlotData, meal: LogRecipeCardData) => {
    if (!meal.entryRecipeId) {
      toast.error("This meal can't be edited yet. Contact support.");
      return;
    }
    // A logged meal waits for a change before Update meal; the editor confirms this once it mounts.
    setEditorStatus({ blocked: true });
    setSelection({ slot, draft: draftFromMeal(slot, meal as LogRecipeCardData & { entryRecipeId: string }) });
  };

  const removeMeal = (slot: LogSlotData, meal: LogRecipeCardData) => {
    const mealId = meal.entryRecipeId;
    if (!mealId) {
      toast.error("This meal can't be removed yet. Contact support.");
      return;
    }
    if (selection?.draft.mealId === mealId) setSelection(null);
    if (onMealRemove) {
      onMealRemove(slot, meal);
      return;
    }
    startSaving(async () => {
      const result = await removeLogMealAction({ familyMemberId, mealId });
      if (result.type === "error") toast.error(result.message);
      else router.refresh();
    });
  };

  const saveMeal = (slot: LogSlotData, draft: Draft, { kind, sourceRecipeId, name, rows, staged, preview }: EditorSave) =>
    startSaving(async () => {
      try {
        const ingredients = rows.flatMap((row) =>
          row.ingredientId && row.unitId && row.amount != null && row.amount > 0
            ? [{ ingredientId: row.ingredientId, unitId: row.unitId, amount: row.amount }]
            : [],
        );
        const draftIngredients = [...staged]
          .filter(([id]) => ingredients.some((row) => row.ingredientId === id))
          .map(([id, values]) => ({
            id,
            values: {
              name: values.name,
              calories: Number(values.calories),
              fats: Number(values.fats),
              carbs: Number(values.carbs),
              proteins: Number(values.proteins),
            },
          }));
        // A changed recipe or kind leaves the plan; switching back to the saved recipe keeps its link.
        const sameMeal = kind === draft.kind && sourceRecipeId === draft.sourceRecipeId;
        const result = await saveLogMealAction({
          familyMemberId,
          dateKey: day.dateKey,
          mealType: slot.mealType,
          mealId: draft.mealId,
          kind,
          sourceRecipeId,
          planSlotId: sameMeal ? draft.planSlotId : null,
          customName: kind === "CUSTOM" ? name.trim() || null : null,
          ingredients,
          ...(draftIngredients.length ? { draftIngredients } : {}),
        });
        if (result.type === "error") {
          toast.error(result.message);
          return;
        }
        const recipe = kind === "RECIPE" && sourceRecipeId ? recipeOptions.find((option) => option.id === toRepositoryMealOptionId(sourceRecipeId)) : null;
        const mealId = result.mealId ?? draft.mealId;
        if (mealId) {
          const title = kind === "RECIPE" ? (recipe?.name ?? draft.title) : name.trim() || defaultCustomName(slot.label);
          const previous = draft.mealId ? findMeal(day, draft.mealId)?.meal : null;
          const kept = kind === draft.kind && sourceRecipeId === draft.sourceRecipeId;
          setPending((current) => [
            ...current.filter((item) => item.meal.entryRecipeId !== mealId),
            {
              mealType: slot.mealType,
              meal: {
                id: mealId,
                entryId: previous?.entryId ?? slot.entryId,
                entryRecipeId: mealId,
                planSlotId: sameMeal ? draft.planSlotId : null,
                sourceRecipeId,
                mealLabel: slot.label,
                cardKind: kind === "RECIPE" ? "recipe" : "custom",
                title,
                slug: kind === "RECIPE" ? (recipe?.slug ?? (kept ? previous?.slug : null) ?? null) : null,
                imageUrl: kind === "RECIPE" ? (recipe?.imageUrl ?? (kept ? previous?.imageUrl : null) ?? null) : null,
                ...preview.macros,
                ingredients: preview.ingredients,
              },
            },
          ]);
        }
        setSelection(null);
        router.refresh();
        toast.success(draft.mealId ? "Meal updated" : `Added to ${slot.label.toLowerCase()}`);
      } catch {
        toast.error("Couldn't save meal. Try again.");
      }
    });

  const slotLabel = selection?.slot.label.toLowerCase() ?? "";
  const isNewMeal = selection != null && !selection.draft.mealId;
  const editor = selection ? (
    <MealEditor
      key={selection.draft.mealId ?? `${selection.slot.mealType}-new`}
      draft={selection.draft}
      label={selection.slot.label}
      recipeOptions={recipeOptions}
      options={ingredientOptions}
      excludedIds={excludedIds}
      ingredientForm={ingredientForm}
      viewport={viewport}
      touch={belowSm}
      saveRef={editorSaveRef}
      onStatusChange={setEditorStatus}
      onSave={(value) => saveMeal(selection.slot, selection.draft, value)}
    />
  ) : null;

  // The primary action stays in the footer while the rows scroll: full width on the phone drawer,
  // regular buttons at the trailing edge on the desktop sheet. Cancel sits before it.
  const footer = selection ? (
    <div className={belowSm ? "grid grid-cols-2 gap-item" : "flex justify-end gap-item"}>
      <Button type="button" variant="outline" onClick={() => setSelection(null)}>
        Cancel
      </Button>
      <Button type="button" onClick={() => editorSaveRef.current?.()} disabled={saving || editorStatus.blocked}>
        {saving ? (isNewMeal ? "Adding…" : "Updating…") : isNewMeal ? `Add to ${slotLabel}` : "Update meal"}
      </Button>
    </div>
  ) : null;

  return (
    <div className="flex min-h-0 flex-col gap-item">
      <div>
        <div className="grid grid-cols-1 items-stretch gap-item sm:grid-cols-2">
          {day.slots.map((slot) => (
            <LogSlotDropZone key={slot.mealType} dateKey={day.dateKey} mealType={slot.mealType} entryId={slot.entryId}>
              {(isOver) => (
                <SlotCard
                  slot={slot}
                  totals={slotTotals(slot)}
                  isActive={isOver || activeMealType === slot.mealType}
                  selectedMealId={selectedMealId}
                  onAdd={() => openAdd(slot)}
                  onOpenMeal={(meal) => openMeal(slot, meal)}
                  onDuplicateMeal={(meal) => {
                    if (meal.entryRecipeId) setDuplicateId(meal.entryRecipeId);
                  }}
                  onRemoveMeal={(meal) => removeMeal(slot, meal)}
                />
              )}
            </LogSlotDropZone>
          ))}
        </div>
      </div>

      <TaskPanel
        open={selection != null}
        onOpenChange={(open) => {
          if (!open) setSelection(null);
        }}
        title={selection ? `${isNewMeal ? "Add to" : "Edit"} ${slotLabel}` : ""}
        description="Choose a recipe or add ingredients."
        footer={footer}
        mobileViewport={viewport}
      >
        {editor}
      </TaskPanel>

      <LogDuplicateEntryDialog
        open={duplicateId != null}
        onOpenChange={(open) => {
          if (!open) setDuplicateId(null);
        }}
        availableDateKeys={days.map((item) => item.dateKey)}
        defaultDateKey={day.dateKey}
        isSubmitting={saving}
        onSubmit={({ targetDay, targetMealType }) => {
          if (!duplicateId) return;
          startSaving(async () => {
            const result = await duplicateLogMealAction({
              familyMemberId,
              mealId: duplicateId,
              targetDateKey: targetDay,
              targetMealType,
            });
            if (result.type === "error") toast.error(result.message);
            else {
              setDuplicateId(null);
              router.refresh();
              toast.success("Meal duplicated");
            }
          });
        }}
      />
    </div>
  );
}
