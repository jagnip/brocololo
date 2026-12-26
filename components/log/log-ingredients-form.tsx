"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  LogIngredientRows,
  type EditableIngredientRow,
  type LogIngredientEditorRow,
  type LogIngredientOption,
} from "./log-ingredient-rows";
import { cn } from "@/lib/utils";

export type { EditableIngredientRow, LogIngredientOption } from "./log-ingredient-rows";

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
  const [rows, setRows] = useState<LogIngredientEditorRow[]>(() =>
    initialRows.map((row) => ({
      ...row,
      key: toRowKey(),
    })),
  );
  // Field-level errors appear after a failed save attempt, like react-hook-form forms.
  const [showRowErrors, setShowRowErrors] = useState(false);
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

  const macros = useMemo(
    () => getMacrosFromRows(rows, ingredientOptions),
    [ingredientOptions, rows],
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
              <LogIngredientRows
                rows={rows}
                ingredientOptions={ingredientOptions}
                rowError={showRowErrors ? getRowError : undefined}
                onChange={setRows}
              />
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
