"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SearchableSelect,
  type SearchableSelectOption,
} from "@/components/ui/searchable-select";
import {
  buildIngredientSearchSourceMap,
  ingredientsToSearchableSelectOptions,
  renderIngredientSearchDropdownLabel,
  renderIngredientSearchTriggerLabel,
} from "@/components/ingredients/ingredient-searchable-select-labels";
import { getDefaultUnitIdForIngredient } from "@/lib/ingredients/default-unit";
import { getUnitDisplayName } from "@/lib/recipes/helpers";
import { cn } from "@/lib/utils";

export type LogIngredientOption = {
  id: string;
  name: string;
  brand: string | null;
  descriptor?: string | null;
  /** Used by ingredient SearchableSelect dropdown (category · descriptor · brand). */
  category?: { name: string } | null;
  defaultUnitId: string | null;
  calories: number;
  proteins: number;
  fats: number;
  carbs: number;
  unitConversions: Array<{
    unitId: string;
    gramsPerUnit: number;
    unitName: string;
    unitNamePlural: string | null;
  }>;
};

export type EditableIngredientRow = {
  ingredientId: string | null;
  unitId: string | null;
  amount: number | null;
};

type DialogRow = EditableIngredientRow & { key: string };

type DailyLogIngredientsFormProps = {
  title: string;
  subtitle: string;
  initialRows: EditableIngredientRow[];
  ingredientOptions: LogIngredientOption[];
  isSaving: boolean;
  recipeOptions: Array<{ id: string; name: string }>;
  selectedRecipeId: string | null;
  initialSelectedRecipeId: string | null;
  onSelectedRecipeIdChange: (nextRecipeId: string | null) => void;
  saveLabel?: string;
  onCancel?: () => void;
  onSave: (rows: EditableIngredientRow[]) => Promise<void>;
};

function isPositiveAmount(amount: number | null) {
  return amount != null && amount > 0;
}

/** First missing field in a row, phrased like the recipe form's field messages. */
function getRowError(row: EditableIngredientRow): string | null {
  if (!row.ingredientId) return "Select an ingredient";
  if (!row.unitId) return "Select a unit";
  if (!isPositiveAmount(row.amount)) return "Enter an amount greater than 0";
  return null;
}

function toRowKey() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `row-${Math.random().toString(36).slice(2)}`;
}

function getMacrosFromRows(
  rows: EditableIngredientRow[],
  ingredientOptions: LogIngredientOption[],
) {
  let calories = 0;
  let proteins = 0;
  let fats = 0;
  let carbs = 0;

  const ingredientById = new Map(
    ingredientOptions.map((option) => [option.id, option]),
  );

  for (const row of rows) {
    if (!row.ingredientId || !row.unitId || row.amount == null) {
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
    const multiplier = grams / 100;
    calories += ingredient.calories * multiplier;
    proteins += ingredient.proteins * multiplier;
    fats += ingredient.fats * multiplier;
    carbs += ingredient.carbs * multiplier;
  }

  const round1 = (value: number) => Math.round(value * 10) / 10;
  return {
    calories: round1(calories),
    proteins: round1(proteins),
    fats: round1(fats),
    carbs: round1(carbs),
  };
}

function toComparableRows(rows: EditableIngredientRow[]) {
  return rows.map((row) => ({
    ingredientId: row.ingredientId,
    unitId: row.unitId,
    amount: row.amount,
  }));
}

export function LogIngredientsForm({
  initialRows,
  ingredientOptions,
  isSaving,
  recipeOptions,
  selectedRecipeId,
  initialSelectedRecipeId,
  onSelectedRecipeIdChange,
  saveLabel = "Save",
  onCancel,
  onSave,
}: DailyLogIngredientsFormProps) {
  const amountInputs = useRef(new Map<string, HTMLInputElement>());
  const [rows, setRows] = useState<DialogRow[]>(() =>
    initialRows.map((row) => ({
      ...row,
      key: toRowKey(),
    })),
  );
  const [localIngredientOptions, setLocalIngredientOptions] =
    useState(ingredientOptions);
  // Field-level errors appear after a failed save attempt, like react-hook-form forms.
  const [showRowErrors, setShowRowErrors] = useState(false);

  useEffect(() => {
    setLocalIngredientOptions(ingredientOptions);
  }, [ingredientOptions]);

  useEffect(() => {
    // Reset editable rows whenever parent context switches to another slot/recipe.
    setShowRowErrors(false);
    setRows(
      initialRows.map((row) => ({
        ...row,
        key: toRowKey(),
      })),
    );
  }, [initialRows]);

  const ingredientById = useMemo(
    () =>
      new Map(
        localIngredientOptions.map((ingredient) => [ingredient.id, ingredient]),
      ),
    [localIngredientOptions],
  );

  const macros = useMemo(
    () => getMacrosFromRows(rows, localIngredientOptions),
    [localIngredientOptions, rows],
  );

  const ingredientSelectSources = useMemo(
    () =>
      localIngredientOptions.map((ingredient) => ({
        id: ingredient.id,
        name: ingredient.name,
        brand: ingredient.brand,
        descriptor: ingredient.descriptor,
        category: ingredient.category ?? null,
      })),
    [localIngredientOptions],
  );

  const ingredientByIdForSelect = useMemo(
    () => buildIngredientSearchSourceMap(ingredientSelectSources),
    [ingredientSelectSources],
  );

  const ingredientSelectOptions = useMemo(
    () => ingredientsToSearchableSelectOptions(ingredientSelectSources),
    [ingredientSelectSources],
  );

  const renderIngredientDropdownLabel = useCallback(
    (option: SearchableSelectOption) =>
      renderIngredientSearchDropdownLabel(option, ingredientByIdForSelect),
    [ingredientByIdForSelect],
  );

  const renderIngredientTriggerLabel = useCallback(
    (option: SearchableSelectOption) =>
      renderIngredientSearchTriggerLabel(option, ingredientByIdForSelect),
    [ingredientByIdForSelect],
  );
  const hasUnsavedChanges = useMemo(() => {
    const normalizedCurrent = toComparableRows(rows);
    const normalizedInitial = toComparableRows(initialRows);
    const rowsChanged =
      JSON.stringify(normalizedCurrent) !== JSON.stringify(normalizedInitial);
    const recipeChanged = selectedRecipeId !== initialSelectedRecipeId;
    // If the slot is fully empty, keep Save disabled.
    if (selectedRecipeId == null && rows.length === 0) {
      return false;
    }
    return rowsChanged || recipeChanged;
  }, [initialRows, rows, selectedRecipeId, initialSelectedRecipeId]);

  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      {
        key: toRowKey(),
        ingredientId: null,
        unitId: null,
        amount: null,
      },
    ]);
  };

  const handleRemoveRow = (rowKey: string) => {
    setRows((prev) => prev.filter((row) => row.key !== rowKey));
  };

  const handleSave = async () => {
    const normalizedRows = rows.map((row) => ({
      ingredientId: row.ingredientId,
      unitId: row.unitId,
      amount: row.amount,
    }));

    if (normalizedRows.some((row) => getRowError(row) != null)) {
      setShowRowErrors(true);
      return;
    }

    setShowRowErrors(false);
    await onSave(normalizedRows);
  };

  return (
    <div className="rounded-lg border">
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
          {/* Same inset as macros + ingredients sections; avoid extra top margin now that the page header is gone. */}
          <div className="border-b px-4 py-4 text-left md:px-6 md:py-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Recipe (optional)
              </p>
              <SearchableSelect
                options={recipeOptions.map((recipe) => ({
                  value: recipe.id,
                  label: recipe.name,
                }))}
                value={selectedRecipeId}
                onValueChange={onSelectedRecipeIdChange}
                placeholder="Select a recipe..."
                searchPlaceholder="Search recipe..."
                emptyLabel="No recipe found."
                allowClear
                clearLabel="Clear recipe"
              />
            </div>
          </div>

          <section className="px-4 py-4 md:px-6 md:py-6 border-b">
            <div className="flex flex-wrap gap-2">
              <Badge variant="default">
                {macros.calories.toFixed(0)} kcal
              </Badge>
              <Badge variant="default">{macros.fats.toFixed(1)}g fat</Badge>
              <Badge variant="default">
                {macros.carbs.toFixed(1)}g carbs
              </Badge>
              <Badge variant="default">
                {macros.proteins.toFixed(1)}g protein
              </Badge>
            </div>
          </section>

          <section
            className={cn(
              "flex flex-col px-4 py-4 md:px-6 md:py-6",
              // 24px between ingredient rows and the action row; only when rows exist (no extra gap when empty).
              rows.length > 0 && "gap-4",
            )}
          >
            {rows.length > 0 ? (
              <div className="space-y-2">
                {rows.map((row) => {
                  const selectedIngredient = row.ingredientId
                    ? ingredientById.get(row.ingredientId)
                    : null;
                  const availableUnits =
                    selectedIngredient?.unitConversions ?? [];
                  const rowError = showRowErrors ? getRowError(row) : null;
                  const rowErrorId = `${row.key}-error`;

                  return (
                    <div
                      key={row.key}
                      // Mobile-only row framing mirrors recipe-page ingredient cards.
                      className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 rounded-md border border-border p-2 sm:rounded-none sm:border-0 sm:p-0 sm:gap-2 sm:grid-cols-[minmax(0,1fr)_96px_128px_auto] lg:grid-cols-[minmax(0,32rem)_96px_128px_auto]"
                    >
                      <div className="min-w-0 col-span-3 sm:col-span-1">
                        <SearchableSelect
                          className="min-w-0 w-full font-normal"
                          options={ingredientSelectOptions}
                          renderLabel={renderIngredientDropdownLabel}
                          renderTriggerLabel={renderIngredientTriggerLabel}
                          value={row.ingredientId}
                          onValueChange={(nextValue) => {
                            if (!nextValue) {
                              setRows((prev) =>
                                prev.map((item) =>
                                  item.key === row.key
                                    ? {
                                        ...item,
                                        ingredientId: null,
                                        unitId: null,
                                        amount: null,
                                      }
                                    : item,
                                ),
                              );
                              return;
                            }

                            const ingredient = ingredientById.get(nextValue);
                            const defaultUnitId = ingredient
                              ? getDefaultUnitIdForIngredient({
                                  defaultUnitId: ingredient.defaultUnitId,
                                  unitConversions:
                                    ingredient.unitConversions.map(
                                      (conversion) => ({
                                        unitId: conversion.unitId,
                                        unit: { name: conversion.unitName },
                                      }),
                                    ),
                                })
                              : null;

                            setRows((prev) =>
                              prev.map((item) =>
                                item.key === row.key
                                  ? {
                                      ...item,
                                      ingredientId: nextValue,
                                      unitId: defaultUnitId,
                                    }
                                  : item,
                              ),
                            );
                            amountInputs.current.get(row.key)?.focus();
                          }}
                          placeholder="Select ingredient..."
                          searchPlaceholder="Search ingredient..."
                          emptyLabel="No ingredient found."
                          allowClear
                          clearLabel="Clear ingredient"
                        />
                      </div>

                      <Input
                        ref={(input) => {
                          if (input) {
                            amountInputs.current.set(row.key, input);
                          } else {
                            amountInputs.current.delete(row.key);
                          }
                        }}
                        type="number"
                        min={0}
                        step="any"
                        placeholder="0"
                        aria-label="Amount"
                        aria-invalid={rowError != null && !isPositiveAmount(row.amount)}
                        aria-describedby={rowError ? rowErrorId : undefined}
                        className="w-full sm:w-24 sm:min-w-24 tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        value={row.amount == null ? "" : row.amount}
                        onChange={(event) => {
                          const amount =
                            event.target.value === ""
                              ? null
                              : Number(event.target.value);
                          setRows((prev) =>
                            prev.map((item) =>
                              item.key === row.key ? { ...item, amount } : item,
                            ),
                          );
                        }}
                      />

                      <div className="min-w-0">
                        <Select
                          value={row.unitId ?? ""}
                          onValueChange={(nextUnitId) => {
                            setRows((prev) =>
                              prev.map((item) =>
                                item.key === row.key
                                  ? { ...item, unitId: nextUnitId }
                                  : item,
                              ),
                            );
                          }}
                          disabled={!selectedIngredient}
                        >
                          <SelectTrigger
                            aria-label="Unit"
                            aria-invalid={rowError != null && row.ingredientId != null && row.unitId == null}
                            aria-describedby={rowError ? rowErrorId : undefined}
                            className="min-w-0 w-full sm:w-32 sm:min-w-32"
                          >
                            <SelectValue placeholder="Unit" />
                          </SelectTrigger>
                          <SelectContent>
                            {availableUnits.map((unit) => (
                              <SelectItem key={unit.unitId} value={unit.unitId}>
                                {getUnitDisplayName({
                                  amount: row.amount,
                                  unitName: unit.unitName,
                                  unitNamePlural: unit.unitNamePlural,
                                })}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="justify-self-start"
                        aria-label="Remove ingredient row"
                        onClick={() => handleRemoveRow(row.key)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>

                      {rowError ? (
                        <p
                          id={rowErrorId}
                          data-slot="form-message"
                          className="col-span-full text-sm text-destructive"
                        >
                          {rowError}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : null}

            <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-start">
              {onCancel ? (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full shrink-0 sm:w-auto"
                  onClick={onCancel}
                  disabled={isSaving}
                >
                  Cancel
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto sm:self-start"
                onClick={handleAddRow}
              >
                Add ingredient
              </Button>
              <Button
                type="button"
                className="w-full sm:w-auto"
                onClick={handleSave}
                disabled={isSaving || !hasUnsavedChanges}
              >
                {isSaving ? "Saving..." : saveLabel}
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
