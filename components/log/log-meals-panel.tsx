"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Copy, Plus, Trash2, X } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { RecipeImagePlaceholder } from "@/components/recipes/recipe-image-placeholder";
import { ingredientsToLogIngredientOptions } from "@/lib/ingredients/to-log-ingredient-options";
import type { LogOnlyIngredientFormValues } from "@/lib/validations/ingredient";
import type { LogDayData, LogRecipeCardData, LogSlotData } from "@/lib/log/view-model";
import { parseMealOptionId, type LogMealSelectorOption } from "@/lib/log/meal-selector-options";
import { cn } from "@/lib/utils";
import { LogDuplicateEntryDialog } from "./log-duplicate-entry-dialog";
import { LogIngredientRows, type LogIngredientEditorRow, type LogIngredientOption } from "./log-ingredient-rows";
import { LogMealPicker } from "./log-meal-picker";
import { LogSlotDropZone } from "./log-slot-drop-zone";
import {
  LogIngredientDialog,
  type IngredientDialogTarget,
  type IngredientDraft,
  type IngredientFormDeps,
} from "./log-ingredient-dialog";
import { preventAutoFocusOnTouch, useLogVisualViewport } from "./use-log-visual-viewport";

type Draft = {
  mealId?: string;
  kind: "RECIPE" | "CUSTOM";
  sourceRecipeId: string | null;
  planSlotId: string | null;
  name: string;
  title: string;
  rows: LogIngredientEditorRow[];
  /** Saved, but the refreshed day hasn't arrived yet: its plan link is unknown, so Save waits. */
  provisional?: boolean;
};

type Selection =
  | { type: "pick"; slot: LogSlotData }
  | { type: "edit"; slot: LogSlotData; draft: Draft }
  | null;
type Macros = { calories: number; fats: number; carbs: number; proteins: number };

const MACRO_KEYS = [
  ["calories", "kcal"],
  ["fats", "g fat"],
  ["carbs", "g carbs"],
  ["proteins", "g protein"],
] as const;

const SECTION_LABEL = "text-xs font-semibold uppercase tracking-wide text-muted-foreground";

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

function getRowError(row: LogIngredientEditorRow): string | null {
  if (!row.ingredientId) return "Select an ingredient";
  if (!row.unitId) return "Select a unit";
  if (row.amount == null || row.amount <= 0) return "Enter an amount greater than 0";
  return null;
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

function findMeal(day: LogDayData, mealId: string) {
  for (const slot of day.slots) {
    const meal = slot.recipes.find((item) => item.entryRecipeId === mealId);
    if (meal) return { slot, meal: meal as LogRecipeCardData & { entryRecipeId: string } };
  }
  return null;
}

/** Same breakpoint as LogActiveDayView: below `sm` the editor moves into a bottom sheet. */
function useIsBelowSm() {
  const [isBelow, setIsBelow] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 639px)");
    const sync = () => setIsBelow(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return isBelow;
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
        <div className="flex min-w-0 items-center gap-item p-nest">
          <span className="relative size-8 shrink-0 overflow-hidden rounded-sm">
            {meal.imageUrl && meal.cardKind !== "custom" ? (
              <Image src={meal.imageUrl} alt="" width={32} height={32} className="size-8 object-cover" />
            ) : (
              <RecipeImagePlaceholder showLabel={false} variant="custom-meal" />
            )}
          </span>
          <span className="min-w-0 flex-1 truncate type-body font-medium" title={meal.title}>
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
        <ul className="space-y-2">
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
          <span className="text-xs text-muted-foreground">Drag to add</span>
        </button>
      )}
    </Card>
  );
}

function MealEditor({
  draft,
  label,
  options,
  excludedIds,
  ingredientForm,
  viewport,
  pinActions,
  saving,
  onSave,
  onMacrosChange,
}: {
  draft: Draft;
  label: string;
  options: LogIngredientOption[];
  excludedIds: ReadonlySet<string>;
  ingredientForm?: IngredientFormDeps;
  viewport?: { height: number; bottomInset: number } | null;
  /** In the sheet, keep the action row visible above the keyboard. */
  pinActions: boolean;
  saving: boolean;
  onSave: (name: string, rows: LogIngredientEditorRow[], staged: Map<string, IngredientDraft>) => void;
  onMacrosChange: (value: { draft: Draft; macros: Macros }) => void;
}) {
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
  const scrollerRef = useRef<HTMLDivElement>(null);
  const previousRowCount = useRef(rows.length);

  // A newly added row lands below the fold; scroll the editor's own scroller to the end (not on first
  // render). scrollIntoView walks every scrolling ancestor and iOS Safari drops it inside the fixed
  // sheet, so scroll the one container directly, after the new row has laid out.
  useEffect(() => {
    if (rows.length > previousRowCount.current) {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const frame = requestAnimationFrame(() => {
        const scroller = scrollerRef.current;
        scroller?.scrollTo({ top: scroller.scrollHeight, behavior: reduceMotion ? "auto" : "smooth" });
      });
      previousRowCount.current = rows.length;
      return () => cancelAnimationFrame(frame);
    }
    previousRowCount.current = rows.length;
  }, [rows.length]);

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

  useEffect(() => {
    onMacrosChange({
      draft,
      macros: { calories: macros.calories, fats: macros.fats, carbs: macros.carbs, proteins: macros.proteins },
    });
  }, [draft, onMacrosChange, macros.calories, macros.fats, macros.carbs, macros.proteins]);

  const changed =
    !draft.mealId || name.trim() !== draft.name.trim() || comparableRows(rows) !== comparableRows(draft.rows);

  const handleSave = () => {
    if (rows.some((row) => getRowError(row) != null)) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    onSave(name, rows, staged);
  };

  /**
   * The new row's ingredient search opens and takes focus, ready to type. iOS only raises the keyboard
   * for focus that happens inside the tap, so focus a hidden input now; the search takes over after.
   */
  const addIngredientRow = () => {
    const key = rowKey();
    if (pinActions) focusProxyRef.current?.focus({ preventScroll: true });
    setRows((current) => [...current, { key, ingredientId: null, unitId: null, amount: null }]);
    setAutoOpenRowKey(key);
  };

  const saveDisabled = saving || ingredientSaving || draft.provisional === true || !changed;

  // Sheet (phone): two full-width buttons stacked. Duplicate and Remove already sit on every meal row,
  // and the corner ✕ closes. Editor column (desktop): inline [Add ingredient][Save].
  const actions = pinActions ? (
    <div className="flex w-full min-w-0 flex-col gap-item">
      <Button type="button" variant="outline" className="w-full" onClick={addIngredientRow}>
        Add ingredient
      </Button>
      <Button type="button" className="w-full" onClick={handleSave} disabled={saveDisabled}>
        {saving ? "Saving..." : "Save"}
      </Button>
    </div>
  ) : (
    <div className="flex w-full min-w-0 flex-col gap-item sm:flex-row sm:items-center sm:justify-start">
      <Button type="button" variant="outline" className="w-full sm:w-auto sm:self-start" onClick={addIngredientRow}>
        Add ingredient
      </Button>
      <Button type="button" className="w-full sm:w-auto" onClick={handleSave} disabled={saveDisabled}>
        {saving ? "Saving..." : "Save"}
      </Button>
    </div>
  );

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
    <div className="flex h-full min-h-0 flex-col">
      <div ref={scrollerRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        <div className="space-y-2 border-b px-4 py-4 text-left md:px-6 md:py-6">
          {draft.kind === "CUSTOM" ? (
            <>
              <Label htmlFor="log-meal-name">Meal name (optional)</Label>
              <Input
                id="log-meal-name"
                value={name}
                placeholder={defaultCustomName(label)}
                onChange={(event) => setName(event.target.value)}
              />
            </>
          ) : (
            <>
              <p className={SECTION_LABEL}>Recipe</p>
              <p className="truncate type-body font-medium" title={draft.title}>
                {draft.title}
              </p>
            </>
          )}
        </div>

        <section className="border-b px-4 py-4 md:px-6 md:py-6">
          <div className="flex flex-wrap gap-item">
            {MACRO_KEYS.map(([key, unit]) => (
              <Badge key={key} variant="default">
                {formatMacro(key, macros[key])}
                {key === "calories" ? " " : ""}
                {unit}
              </Badge>
            ))}
          </div>
        </section>

        <section className={cn("flex flex-col px-4 py-4 md:px-6 md:py-6", rows.length > 0 && "gap-4")}>
          {rows.length > 0 ? (
            <LogIngredientRows
              rows={rows}
              ingredientOptions={allOptions}
              autoOpenRowKey={autoOpenRowKey}
              searchExcludedIds={hiddenIds}
              onChange={setRows}
              rowError={showErrors ? getRowError : undefined}
              onCreateIngredient={
                ingredientForm
                  ? (key, typedName) => {
                      // Tapping Create opens a dialog that focuses calories; on iOS the keyboard only follows
                      // focus that starts inside the tap, so focus the hidden input now and let the dialog take over.
                      if (pinActions) focusProxyRef.current?.focus({ preventScroll: true });
                      setDialog({ rowKey: key, target: { mode: "create", initialName: typedName } });
                    }
                  : undefined
              }
              onEditIngredient={ingredientForm ? openIngredientEdit : undefined}
            />
          ) : (
            <p className="mb-4 type-caption text-muted-foreground">No ingredients yet.</p>
          )}
          {pinActions ? null : actions}
        </section>
      </div>

      {pinActions ? <div className="shrink-0 border-t px-4 py-3">{actions}</div> : null}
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
  day,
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
  const [liveMacros, setLiveMacros] = useState<{ draft: Draft; macros: Macros } | null>(null);
  const [duplicateId, setDuplicateId] = useState<string | null>(null);
  /** A meal just saved on desktop: reopen it from the refreshed day so the editor shows saved data. */
  const [reopenMealId, setReopenMealId] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const focusProxyRef = useRef<HTMLInputElement>(null);
  const viewport = useLogVisualViewport();
  const belowSm = useIsBelowSm();

  useEffect(() => {
    setSelection(null);
    setReopenMealId(null);
  }, [day.dateKey, familyMemberId]);

  useEffect(() => {
    if (!reopenMealId) return;
    const found = findMeal(day, reopenMealId);
    if (!found) return;
    setSelection({ type: "edit", slot: found.slot, draft: draftFromMeal(found.slot, found.meal) });
    setReopenMealId(null);
  }, [day, reopenMealId]);

  // A selected meal follows its refreshed slot (e.g. after a drag), keeping the open draft.
  const selection: Selection =
    storedSelection?.type === "edit" && storedSelection.draft.mealId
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

  const selectedMealId = selection?.type === "edit" ? (selection.draft.mealId ?? null) : null;
  const activeMealType =
    selection?.type === "pick" || (selection?.type === "edit" && !selection.draft.mealId)
      ? selection.slot.mealType
      : null;

  /** Slot totals with the open editor's live macros in place of its saved meal. */
  const slotTotals = (slot: LogSlotData): Macros => {
    const live =
      selection?.type === "edit" && liveMacros?.draft === selection.draft && selection.slot.mealType === slot.mealType
        ? liveMacros.macros
        : null;
    const totals = { calories: 0, fats: 0, carbs: 0, proteins: 0 };
    for (const [key] of MACRO_KEYS) {
      totals[key] = slot.recipes.reduce(
        (sum, meal) =>
          sum + (live && selection?.type === "edit" && meal.entryRecipeId === selection.draft.mealId ? live[key] : meal[key]),
        0,
      );
      if (live && selection?.type === "edit" && !selection.draft.mealId) totals[key] += live[key];
    }
    return totals;
  };

  /**
   * Add opens the search with the keyboard already up. iOS only shows the keyboard when focus
   * happens inside the tap itself, and the sheet mounts a frame later, so focus a hidden input
   * now; moving focus into the search input afterwards keeps the keyboard open.
   */
  const openAdd = (slot: LogSlotData) => {
    if (belowSm) focusProxyRef.current?.focus({ preventScroll: true });
    setSelection({ type: "pick", slot });
  };

  const openMeal = (slot: LogSlotData, meal: LogRecipeCardData) => {
    if (!meal.entryRecipeId) {
      toast.error("This meal cannot be edited until its migration is complete");
      return;
    }
    setSelection({
      type: "edit",
      slot,
      draft: draftFromMeal(slot, meal as LogRecipeCardData & { entryRecipeId: string }),
    });
  };

  const removeMeal = (slot: LogSlotData, meal: LogRecipeCardData) => {
    const mealId = meal.entryRecipeId;
    if (!mealId) {
      toast.error("This meal cannot be removed until its migration is complete");
      return;
    }
    if (selection?.type === "edit" && selection.draft.mealId === mealId) setSelection(null);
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

  const pickRecipe = (slot: LogSlotData, option: LogMealSelectorOption) => {
    const parsed = parseMealOptionId(option.id);
    if (parsed?.kind !== "repository" || saving) return;
    startSaving(async () => {
      try {
        const result = await saveLogMealAction({
          familyMemberId,
          dateKey: day.dateKey,
          mealType: slot.mealType,
          kind: "RECIPE",
          sourceRecipeId: parsed.recipeId,
          planSlotId: null,
          customName: null,
          ingredients: option.initialRows,
        });
        if (result.type === "error") {
          toast.error(result.message);
          return;
        }
        // The recipe is logged in one tap; its editor opens so the portion can be adjusted.
        setSelection({
          type: "edit",
          slot,
          draft: {
            mealId: result.mealId,
            kind: "RECIPE",
            sourceRecipeId: parsed.recipeId,
            planSlotId: null,
            name: "",
            title: option.name,
            rows: option.initialRows.map((row) => ({ key: rowKey(), ...row })),
            provisional: true,
          },
        });
        setReopenMealId(result.mealId);
        router.refresh();
      } catch {
        toast.error("Couldn't save meal. Try again.");
      }
    });
  };

  const saveMeal = (
    slot: LogSlotData,
    draft: Draft,
    name: string,
    rows: LogIngredientEditorRow[],
    staged: Map<string, IngredientDraft>,
  ) =>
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
        const result = await saveLogMealAction({
          familyMemberId,
          dateKey: day.dateKey,
          mealType: slot.mealType,
          mealId: draft.mealId,
          kind: draft.kind,
          sourceRecipeId: draft.sourceRecipeId,
          planSlotId: draft.planSlotId,
          customName: draft.kind === "CUSTOM" ? name.trim() || null : null,
          ingredients,
          ...(draftIngredients.length ? { draftIngredients } : {}),
        });
        if (result.type === "error") {
          toast.error(result.message);
          return;
        }
        // Phone: the sheet closes after Save. Desktop: the editor keeps the saved meal open.
        setLiveMacros(null);
        if (belowSm) setSelection(null);
        else setReopenMealId(result.mealId);
        router.refresh();
        toast.success("Ingredients updated");
      } catch {
        toast.error("Couldn't save meal. Try again.");
      }
    });

  const editorBody =
    selection?.type === "pick" ? (
      <LogMealPicker
        label={selection.slot.label}
        recipeOptions={recipeOptions}
        onNewCustomMeal={(name) =>
          setSelection({
            type: "edit",
            slot: selection.slot,
            draft: {
              kind: "CUSTOM",
              sourceRecipeId: null,
              planSlotId: null,
              name: name ?? "",
              title: name ?? defaultCustomName(selection.slot.label),
              rows: [],
            },
          })
        }
        onPickRecipe={(option) => pickRecipe(selection.slot, option)}
      />
    ) : selection?.type === "edit" ? (
      <MealEditor
        key={selection.draft.mealId ?? `${selection.slot.mealType}-${selection.draft.title}`}
        draft={selection.draft}
        label={selection.slot.label}
        options={ingredientOptions}
        excludedIds={excludedIds}
        ingredientForm={ingredientForm}
        viewport={viewport}
        pinActions={belowSm}
        saving={saving}
        onMacrosChange={setLiveMacros}
        onSave={(name, rows, staged) => saveMeal(selection.slot, selection.draft, name, rows, staged)}
      />
    ) : null;

  const sheetTitle =
    selection?.type === "pick"
      ? `Add to ${selection.slot.label.toLowerCase()}`
      : selection?.type === "edit"
        ? selection.draft.title
        : "";

  return (
    <div className="flex min-h-0 flex-col gap-y-2 lg:grid lg:grid-cols-5 lg:content-start lg:gap-x-2 lg:gap-y-2">
      <div className="lg:col-span-2">
        <div className="grid items-stretch gap-4 sm:grid-cols-2 sm:gap-2 lg:grid-cols-1 lg:gap-2">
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

      <div className="min-h-0 lg:col-span-3">
        {!belowSm && editorBody ? <div className="rounded-lg border">{editorBody}</div> : null}
      </div>

      <Sheet
        open={belowSm && selection != null}
        onOpenChange={(open) => {
          if (!open) setSelection(null);
        }}
      >
        <SheetContent
          side="bottom"
          className="h-5/6 gap-0 overflow-hidden"
          style={
            viewport
              ? { bottom: viewport.bottomInset, height: Math.min((window.innerHeight * 5) / 6, viewport.height) }
              : undefined
          }
          // Add: the search input focuses itself on mount, so stop the sheet moving focus to the
          // first tabbable (the header ✕). Editing a meal keeps the keyboard down on touch.
          onOpenAutoFocus={selection?.type === "pick" ? (event) => event.preventDefault() : preventAutoFocusOnTouch}
          showCloseButton={false}
        >
          {/* Own close button in the header row so ✕ centres on the title line. */}
          <SheetHeader className="shrink-0 flex-row items-center justify-between gap-item border-b py-3">
            <SheetTitle className="min-w-0 truncate">{sheetTitle}</SheetTitle>
            <SheetClose asChild>
              <Button type="button" variant="ghost" size="icon-sm" className="-mr-2 shrink-0" aria-label="Close">
                <X className="size-4" />
              </Button>
            </SheetClose>
          </SheetHeader>
          <div className="flex min-h-0 flex-1 flex-col">{editorBody}</div>
        </SheetContent>
      </Sheet>

      <input
        ref={focusProxyRef}
        aria-hidden
        tabIndex={-1}
        className="pointer-events-none fixed left-0 top-0 size-px text-base opacity-0"
      />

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
