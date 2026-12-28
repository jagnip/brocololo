"use client";

// PROTOTYPE variant A — "Bottom sheet", rebuilt on the real Log patterns:
// each slot is one container card holding its meals (draggable rows, selected state), the editor uses
// LogIngredientRows with SearchableSelectWithAction + Create "X", and edits save explicitly.
// Below `sm` the editor opens in a bottom sheet; from `sm` up it sits in the existing editor column.

import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import Image from "next/image";
import { Card } from "@/components/ui/card";
import { RecipeImagePlaceholder } from "@/components/recipes/recipe-image-placeholder";
import { LogDuplicateEntryDialog } from "@/components/log/log-duplicate-entry-dialog";
import {
  LogIngredientRows,
  type LogIngredientEditorRow,
} from "@/components/log/log-ingredient-rows";
import type { LogMealSelectorOption } from "@/lib/log/meal-selector-options";
import { cn } from "@/lib/utils";
import { searchByName } from "./prototype-shared";
import { PrototypeIngredientDialog, type IngredientDialogTarget } from "./prototype-ingredient-dialog";
import {
  defaultCustomName,
  mealTitle,
  protoId,
  toLogIngredientOption,
  type IngredientFormDeps,
  type PrototypeLogState,
  type ProtoMacros,
  type ProtoMeal,
  type ProtoSlot,
} from "./use-prototype-log-state";
import { preventAutoFocusOnTouch, useVisualViewport } from "./use-visual-viewport";
import { ProtoSlotDropZone } from "./prototype-dnd";

type EditorTarget =
  | { type: "pick"; mealType: ProtoSlot["mealType"] }
  | { type: "new"; mealType: ProtoSlot["mealType"]; meal: ProtoMeal }
  | { type: "edit"; mealId: string }
  | null;

type VariantAProps = {
  state: PrototypeLogState;
  recipeOptions: LogMealSelectorOption[];
  dayKey: string;
  dayKeys: string[];
  ingredientForm: IngredientFormDeps;
};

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

const SECTION_LABEL = "text-xs font-semibold uppercase tracking-wide text-muted-foreground";

export function VariantASheet({ state, recipeOptions, dayKey, dayKeys, ingredientForm }: VariantAProps) {
  const [editor, setEditor] = useState<EditorTarget>(null);
  const [duplicateMealId, setDuplicateMealId] = useState<string | null>(null);
  const belowSm = useIsBelowSm();
  const viewport = useVisualViewport();
  const focusProxyRef = useRef<HTMLInputElement>(null);

  /**
   * Add opens the search with the keyboard already up. iOS only shows the keyboard when focus
   * happens inside the tap itself, and the sheet mounts a frame later, so focus a hidden input
   * now; moving focus into the search input afterwards keeps the keyboard open.
   */
  const openAdd = (mealType: ProtoSlot["mealType"]) => {
    if (belowSm) focusProxyRef.current?.focus({ preventScroll: true });
    setEditor({ type: "pick", mealType });
  };

  const editingMeal =
    editor?.type === "edit"
      ? state.slots.flatMap((slot) => slot.meals).find((meal) => meal.id === editor.mealId) ?? null
      : null;
  const editorMealType =
    editor?.type === "edit"
      ? state.slots.find((slot) => slot.meals.some((meal) => meal.id === editor.mealId))?.mealType
      : editor?.mealType;
  const editorLabel = state.slots.find((slot) => slot.mealType === editorMealType)?.label ?? "Lunch";

  const selectedMealId = editor?.type === "edit" ? editor.mealId : null;
  const pickingMealType = editor?.type === "pick" || editor?.type === "new" ? editor.mealType : null;

  const removeMeal = (mealId: string) => {
    state.actions.removeMeal(mealId);
    if (editor?.type === "edit" && editor.mealId === mealId) setEditor(null);
  };

  const editorBody =
    editor?.type === "pick" ? (
      <PickMealPanel
        recipeOptions={recipeOptions}
        label={editorLabel}
        onPickRecipe={(option) =>
          setEditor({
            type: "new",
            mealType: editor.mealType,
            meal: {
              id: protoId("meal"),
              kind: option.kind === "repository" ? "recipe" : "custom",
              recipeName: option.kind === "repository" ? option.name : null,
              name: option.kind === "repository" ? null : option.name,
              rows: option.initialRows.map((row) => ({ key: protoId("row"), ...row })),
              imageUrl: option.imageUrl ?? null,
              slug: option.slug ?? null,
            },
          })
        }
        onNewCustomMeal={(name) =>
          setEditor({
            type: "new",
            mealType: editor.mealType,
            meal: {
              id: protoId("meal"),
              kind: "custom",
              recipeName: null,
              name,
              rows: [],
              imageUrl: null,
              slug: null,
            },
          })
        }
      />
    ) : editor?.type === "new" || editingMeal ? (
      <MealEditor
        key={editor?.type === "new" ? editor.meal.id : editingMeal?.id}
        state={state}
        meal={editor?.type === "new" ? editor.meal : (editingMeal as ProtoMeal)}
        label={editorLabel}
        isNew={editor?.type === "new"}
        ingredientForm={ingredientForm}
        pinActions={belowSm}
        dialogMaxHeight={viewport?.height}
        onSave={(patch) => {
          if (editor?.type === "new") {
            state.actions.insertMeal(editor.mealType, { ...editor.meal, ...patch });
            setEditor(belowSm ? null : { type: "edit", mealId: editor.meal.id });
          } else if (editingMeal) {
            state.actions.saveMeal(editingMeal.id, patch);
            if (belowSm) setEditor(null);
          }
          toast.success("Ingredients updated");
        }}
      />
    ) : null;

  const sheetTitle =
    editor?.type === "pick"
      ? `Add to ${editorLabel.toLowerCase()}`
      : editor?.type === "new"
        ? mealTitle(editor.meal, editorLabel)
        : editingMeal
          ? mealTitle(editingMeal, editorLabel)
          : "";

  return (
    <div className="flex min-h-0 flex-col gap-y-2 lg:grid lg:grid-cols-5 lg:content-start lg:gap-x-2 lg:gap-y-2">
      <div className="lg:col-span-2">
        {/* Same slot grid as LogActiveDayView. */}
        <div className="grid items-stretch gap-4 sm:grid-cols-2 sm:gap-2 lg:grid-cols-1 lg:gap-2">
          {state.slots.map((slot) => (
            <ProtoSlotDropZone key={slot.mealType} mealType={slot.mealType} className="h-full">
              {(isOver) => (
                <SlotContainer
                  state={state}
                  slot={slot}
                  dayKey={dayKey}
                  selectedMealId={selectedMealId}
                  isAdding={pickingMealType === slot.mealType}
                  isOver={isOver}
                  onAdd={() => openAdd(slot.mealType)}
                  onOpenMeal={(mealId) => setEditor({ type: "edit", mealId })}
                  onDuplicateMeal={setDuplicateMealId}
                  onRemoveMeal={removeMeal}
                />
              )}
            </ProtoSlotDropZone>
          ))}
        </div>
      </div>

      <div className="min-h-0 lg:col-span-3">
        {!belowSm && editorBody ? <div className="rounded-lg border">{editorBody}</div> : null}
      </div>

      <Sheet
        open={belowSm && editor != null}
        onOpenChange={(open) => (!open ? setEditor(null) : null)}
      >
        <SheetContent
          side="bottom"
          className="h-5/6 gap-0 overflow-hidden"
          style={
            viewport
              ? {
                  bottom: viewport.bottomInset,
                  height: Math.min((window.innerHeight * 5) / 6, viewport.height),
                }
              : undefined
          }
          // Add: the search input focuses itself on mount, so stop the sheet moving focus to the
          // first tabbable (now the header ✕). Editing a meal keeps the keyboard down on touch.
          onOpenAutoFocus={
            editor?.type === "pick" ? (event) => event.preventDefault() : preventAutoFocusOnTouch
          }
          showCloseButton={false}
        >
          {/* Own close button in the header row so ✕ centres on the title line (the primitive's is pinned at top-4). */}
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
        open={duplicateMealId != null}
        onOpenChange={(open) => (!open ? setDuplicateMealId(null) : null)}
        availableDateKeys={dayKeys}
        defaultDateKey={dayKey}
        isSubmitting={false}
        onSubmit={({ targetDay, targetMealType }) => {
          if (!duplicateMealId) return;
          if (targetDay === dayKey) {
            state.actions.duplicateMeal(duplicateMealId, targetMealType);
            toast.success("Meal duplicated");
          } else {
            toast.info(`Prototype shows one day only. Copy to ${targetDay} isn't displayed.`);
          }
          setDuplicateMealId(null);
        }}
      />
    </div>
  );
}

/**
 * One card per slot: the container that groups every meal logged in it.
 * Title follows the card-title preset (`type-h3`, as in planner and recipe cards); rows follow
 * PlanMealChecklist rows (row Card, 32px thumbnail, `type-body` name, `type-caption` number).
 */
function SlotContainer({
  state,
  slot,
  dayKey,
  selectedMealId,
  isAdding,
  isOver,
  onAdd,
  onOpenMeal,
  onDuplicateMeal,
  onRemoveMeal,
}: {
  state: PrototypeLogState;
  slot: ProtoSlot;
  dayKey: string;
  selectedMealId: string | null;
  isAdding: boolean;
  isOver: boolean;
  onAdd: () => void;
  onOpenMeal: (mealId: string) => void;
  onDuplicateMeal: (mealId: string) => void;
  onRemoveMeal: (mealId: string) => void;
}) {
  const slotMacros = state.macrosForRows(slot.meals.flatMap((meal) => meal.rows));
  const slotLabel = slot.label.toLowerCase();
  return (
    <Card
      data-drop-over={isOver ? "true" : undefined}
      className={cn(
        "h-full gap-block rounded-lg px-card-x py-card-y shadow-none transition-colors",
        // Same active surface as the empty log slot / selected log card.
        isOver || isAdding ? "border-primary bg-accent/50" : "border-border bg-card",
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
        {/* Badge primitive defaults (no local padding or type overrides, per DESIGN.md). */}
        <div className="flex min-w-0 flex-wrap gap-item">
          <Badge variant="outline" className="tabular-nums">
            {slotMacros.calories.toFixed(0)} kcal
          </Badge>
          <Badge variant="outline" className="tabular-nums">
            {slotMacros.fats.toFixed(1)}g fat
          </Badge>
          <Badge variant="outline" className="tabular-nums">
            {slotMacros.carbs.toFixed(1)}g carbs
          </Badge>
          <Badge variant="outline" className="tabular-nums">
            {slotMacros.proteins.toFixed(1)}g protein
          </Badge>
        </div>
      </div>
      {slot.meals.length > 0 ? (
        <ul className="space-y-2">
          {slot.meals.map((meal) => (
            <MealRow
              key={meal.id}
              state={state}
              slot={slot}
              meal={meal}
              dayKey={dayKey}
              isSelected={meal.id === selectedMealId}
              onOpen={() => onOpenMeal(meal.id)}
              onDuplicate={() => onDuplicateMeal(meal.id)}
              onRemove={() => onRemoveMeal(meal.id)}
            />
          ))}
        </ul>
      ) : (
        // Existing empty-slot language from LogSlots: dashed area, plus circle, "Drag to add".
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

/** A meal inside a slot. Draggable like LogRecipeCard; the drop monitor moves it between slots. */
function MealRow({
  state,
  slot,
  meal,
  dayKey,
  isSelected,
  onOpen,
  onDuplicate,
  onRemove,
}: {
  state: PrototypeLogState;
  slot: ProtoSlot;
  meal: ProtoMeal;
  dayKey: string;
  isSelected: boolean;
  onOpen: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `proto-meal-${meal.id}`,
    // Same data shape as LogRecipeCard; the real handler ignores it (prototype ids match no entry).
    data: { type: "log-slot-item", entryId: meal.id, dateKey: dayKey, mealType: slot.mealType },
  });
  const macros = state.macrosForRows(meal.rows);
  const title = mealTitle(meal, slot.label);
  return (
    <li>
      <Card
        ref={setNodeRef}
        style={{ transform: CSS.Translate.toString(transform), opacity: isDragging ? 0.5 : 1 }}
        {...attributes}
        {...listeners}
        role="button"
        tabIndex={0}
        aria-pressed={isSelected}
        aria-label={`${title}, ${macros.calories.toFixed(0)} kcal`}
        className={cn(
          "group/row cursor-grab gap-0 overflow-hidden rounded-md py-0 shadow-none outline-none transition-colors active:cursor-grabbing",
          // Long press drags: keep page scroll, and stop iOS selecting text or showing the callout.
          "touch-manipulation select-none [-webkit-touch-callout:none]",
          "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
          isSelected ? "border-primary bg-accent/50" : "hover:bg-muted/40 focus-within:bg-muted/40",
        )}
        onClick={onOpen}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          // Mirrors LogRecipeCard: Enter opens the meal, other keys go to the drag sensor.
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
            {meal.imageUrl && meal.kind !== "custom" ? (
              <Image src={meal.imageUrl} alt="" width={32} height={32} className="size-8 object-cover" />
            ) : (
              <RecipeImagePlaceholder showLabel={false} />
            )}
          </span>
          <span className="min-w-0 flex-1 truncate type-body font-medium" title={title}>
            {title}
          </span>
          {/*
            Phone-sized or touch: actions always (kcal is in the slot badges).
            `sm`+ with a mouse: kcal, swapped for the actions on hover or keyboard focus only
            (not mouse focus, which would leave them stuck open after a click).
          */}
          <span className="hidden type-caption shrink-0 tabular-nums text-muted-foreground sm:pointer-fine:inline sm:pointer-fine:group-hover/row:hidden sm:pointer-fine:group-focus-visible/row:hidden sm:pointer-fine:group-has-[:focus-visible]/row:hidden">
            {macros.calories.toFixed(0)} kcal
          </span>
          <div
            className="flex shrink-0 items-center gap-tight sm:pointer-fine:hidden sm:pointer-fine:group-hover/row:flex sm:pointer-fine:group-focus-visible/row:flex sm:pointer-fine:group-has-[:focus-visible]/row:flex"
            // Actions own their pointer events so they never start a drag or open the meal.
            onPointerDown={(event) => event.stopPropagation()}
          >
            {/* Same controls as LogRecipeCard's card actions. */}
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="text-muted-foreground hover:text-foreground"
              aria-label="Duplicate to another date"
              onClick={(event) => {
                event.stopPropagation();
                onDuplicate();
              }}
            >
              <Copy className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="text-muted-foreground hover:text-destructive"
              aria-label="Remove from slot"
              onClick={(event) => {
                event.stopPropagation();
                onRemove();
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </li>
  );
}

function PickMealPanel({
  recipeOptions,
  label,
  onPickRecipe,
  onNewCustomMeal,
}: {
  recipeOptions: LogMealSelectorOption[];
  label: ProtoSlot["label"];
  onPickRecipe: (option: LogMealSelectorOption) => void;
  onNewCustomMeal: (name: string | null) => void;
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const trimmed = query.trim();
  const recipeResults = searchByName(recipeOptions, query);
  // Opening Add puts the cursor straight in the search (sheet and desktop editor column).
  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);
  // One list: a new custom meal and every recipe are equal choices; typing names the custom meal.
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-4 py-4 md:px-6 md:py-6">
      <Command shouldFilter={false} className="h-auto rounded-md border">
        <CommandInput
          ref={inputRef}
          value={query}
          onValueChange={setQuery}
          enterKeyHint="search"
          placeholder="Search recipes or name a meal"
        />
        <CommandList className="max-h-none">
          <CommandGroup>
            <CommandItem value="new-custom-meal" onSelect={() => onNewCustomMeal(trimmed || null)}>
              <Plus />
              {trimmed
                ? `New custom meal "${trimmed}"`
                : `New custom meal (${defaultCustomName(label)})`}
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Recipes">
            {recipeResults.map((option) => (
              <CommandItem key={option.id} value={option.id} onSelect={() => onPickRecipe(option)}>
                <span className="truncate">{option.name}</span>
              </CommandItem>
            ))}
            {recipeResults.length === 0 ? (
              // CommandEmpty can't show here (New custom meal is always a result), so mirror its
              // look and the recipe selector's copy from LogIngredientsForm.
              <p role="status" className="py-6 text-center text-sm">
                No recipe found.
              </p>
            ) : null}
          </CommandGroup>
        </CommandList>
      </Command>
    </div>
  );
}

type IngredientDialogState =
  | { rowKey: string; target: Extract<IngredientDialogTarget, { mode: "create" }> }
  | { rowKey: null; target: Extract<IngredientDialogTarget, { mode: "edit" }> }
  | null;

/** Same row rules as LogIngredientsForm. */
function getRowError(row: LogIngredientEditorRow): string | null {
  if (!row.ingredientId) return "Select an ingredient";
  if (!row.unitId) return "Select a unit";
  if (row.amount == null || !(row.amount > 0)) return "Enter an amount greater than 0";
  return null;
}

function MacroBadges({ macros }: { macros: ProtoMacros }) {
  return (
    <div className="flex flex-wrap gap-item">
      <Badge variant="default">{macros.calories.toFixed(0)} kcal</Badge>
      <Badge variant="default">{macros.fats.toFixed(1)}g fat</Badge>
      <Badge variant="default">{macros.carbs.toFixed(1)}g carbs</Badge>
      <Badge variant="default">{macros.proteins.toFixed(1)}g protein</Badge>
    </div>
  );
}

function MealEditor({
  state,
  meal,
  label,
  isNew,
  ingredientForm,
  pinActions,
  dialogMaxHeight,
  onSave,
}: {
  state: PrototypeLogState;
  meal: ProtoMeal;
  label: ProtoSlot["label"];
  isNew: boolean;
  ingredientForm: IngredientFormDeps;
  /** In the sheet, keep the action row visible above the keyboard. */
  pinActions: boolean;
  dialogMaxHeight?: number;
  onSave: (patch: Pick<ProtoMeal, "name" | "rows">) => void;
}) {
  const [name, setName] = useState(meal.name ?? "");
  const [rows, setRows] = useState<LogIngredientEditorRow[]>(() => meal.rows.map((row) => ({ ...row })));
  const [showRowErrors, setShowRowErrors] = useState(false);
  const [dialog, setDialog] = useState<IngredientDialogState>(null);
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

  const ingredientOptions = useMemo(
    () => [...state.ingredients.values()].map(toLogIngredientOption),
    [state.ingredients],
  );
  const logOnlyIds = useMemo(
    () =>
      new Set(
        [...state.ingredients.values()].filter((item) => item.source === "log-only").map((item) => item.id),
      ),
    [state.ingredients],
  );

  const completeRows = rows.flatMap((row) =>
    row.ingredientId && row.unitId
      ? [{ key: row.key, ingredientId: row.ingredientId, unitId: row.unitId, amount: row.amount }]
      : [],
  );
  const macros = state.macrosForRows(completeRows);
  const comparable = (list: Array<{ ingredientId: string | null; unitId: string | null; amount: number | null }>) =>
    JSON.stringify(list.map(({ ingredientId, unitId, amount }) => ({ ingredientId, unitId, amount })));
  const hasChanges =
    isNew ||
    (name.trim() || null) !== (meal.name?.trim() || null) ||
    comparable(rows) !== comparable(meal.rows);

  const handleSave = () => {
    if (rows.some((row) => getRowError(row) != null)) {
      setShowRowErrors(true);
      return;
    }
    setShowRowErrors(false);
    onSave({ name: meal.kind === "custom" ? name.trim() || null : meal.name, rows: completeRows });
  };

  /** Puts a freshly created ingredient into the row that asked for it, on its default unit. */
  const fillRow = (rowKey: string, created: { id: string; defaultUnitId: string | null }) =>
    setRows((prev) =>
      prev.map((row) =>
        row.key === rowKey
          ? { ...row, ingredientId: created.id, unitId: created.defaultUnitId ?? "proto-g" }
          : row,
      ),
    );

  const addIngredientRow = () =>
    setRows((prev) => [...prev, { key: protoId("row"), ingredientId: null, unitId: null, amount: null }]);

  // Sheet (phone): two full-width buttons stacked. Duplicate and Remove already sit on every meal row,
  // and the corner ✕ cancels. Editor column (desktop): the LogIngredientsForm action row.
  const actions = pinActions ? (
    <div className="flex w-full min-w-0 flex-col gap-item">
      <Button type="button" variant="outline" className="w-full" onClick={addIngredientRow}>
        Add ingredient
      </Button>
      <Button type="button" className="w-full" onClick={handleSave} disabled={!hasChanges}>
        Save
      </Button>
    </div>
  ) : (
    // Duplicate and Remove already sit on every meal row; selecting another meal leaves this one.
    <div className="flex w-full min-w-0 flex-col gap-item sm:flex-row sm:items-center sm:justify-start">
      <Button type="button" variant="outline" className="w-full sm:w-auto sm:self-start" onClick={addIngredientRow}>
        Add ingredient
      </Button>
      <Button type="button" className="w-full sm:w-auto" onClick={handleSave} disabled={!hasChanges}>
        Save
      </Button>
    </div>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={scrollerRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        <div className="space-y-2 border-b px-4 py-4 text-left md:px-6 md:py-6">
          {meal.kind === "custom" ? (
            <>
              {/* `block`: an inline label sits in a 24px line box and pushes the field down unevenly. */}
              <label htmlFor="proto-meal-name" className={cn("block", SECTION_LABEL)}>
                Meal name (optional)
              </label>
              <Input
                id="proto-meal-name"
                value={name}
                placeholder={defaultCustomName(label)}
                onChange={(event) => setName(event.target.value)}
              />
            </>
          ) : (
            <>
              <p className={SECTION_LABEL}>Recipe</p>
              <p className="type-body truncate font-medium" title={meal.recipeName ?? undefined}>
                {meal.recipeName}
              </p>
            </>
          )}
        </div>

        <section className="border-b px-4 py-4 md:px-6 md:py-6">
          <MacroBadges macros={macros} />
        </section>

        <section className={cn("flex flex-col px-4 py-4 md:px-6 md:py-6", rows.length > 0 && "gap-4")}>
          {rows.length > 0 ? (
            <LogIngredientRows
              rows={rows}
              ingredientOptions={ingredientOptions}
              rowError={showRowErrors ? getRowError : undefined}
              onChange={setRows}
              searchExcludedIds={logOnlyIds}
              onCreateIngredient={(rowKey, typedName) =>
                setDialog({ rowKey, target: { mode: "create", initialName: typedName } })
              }
              onEditIngredient={(ingredientId) => {
                const ingredient = state.ingredients.get(ingredientId);
                if (ingredient) setDialog({ rowKey: null, target: { mode: "edit", ingredient } });
              }}
            />
          ) : (
            <p className="type-caption mb-4 text-muted-foreground">No ingredients yet.</p>
          )}
          {pinActions ? null : actions}
        </section>
      </div>

      {pinActions ? <div className="shrink-0 border-t px-4 py-3">{actions}</div> : null}

      <PrototypeIngredientDialog
        target={dialog?.target ?? null}
        deps={ingredientForm}
        maxHeight={dialogMaxHeight}
        onClose={() => setDialog(null)}
        onSubmitCatalog={(values) => {
          if (!dialog) return;
          if (dialog.target.mode === "create" && dialog.rowKey) {
            fillRow(dialog.rowKey, state.actions.createCatalogIngredient(values, ingredientForm));
          } else if (dialog.target.mode === "edit") {
            state.actions.saveCatalogIngredient(dialog.target.ingredient.id, values, ingredientForm);
          }
          setDialog(null);
        }}
        onSubmitLogOnly={(draft) => {
          if (!dialog) return;
          if (dialog.target.mode === "create" && dialog.rowKey) {
            fillRow(dialog.rowKey, state.actions.createLogOnlyIngredient(draft));
          } else if (dialog.target.mode === "edit") {
            state.actions.updateLogOnlyIngredient(dialog.target.ingredient.id, draft);
          }
          setDialog(null);
        }}
      />
    </div>
  );
}
