"use client";

// PROTOTYPE: Log custom meals in a bottom sheet, shown with `?variant=A` on the Log page.
// Question: what should adding recipes, custom meals and new ingredients to a Log slot look like on a phone?
// Uses the real day, recipes and Catalog ingredients; every change stays in memory. Delete before merging.

import type { LogDayData } from "@/lib/log/view-model";
import type { LogMealSelectorOption } from "@/lib/log/meal-selector-options";
import type { LogIngredientOption } from "@/components/log/log-ingredient-rows";
import { PrototypeStateDump } from "./prototype-shared";
import { usePrototypeLogState, type IngredientFormDeps } from "./use-prototype-log-state";
import { usePlannerPoolDrop } from "./prototype-dnd";
import { VariantASheet } from "./variant-a-sheet";

export const CUSTOM_MEALS_PROTOTYPE_VARIANTS = [{ key: "A", name: "Bottom sheet" }];

/** True when `?variant=` selects a custom-meals prototype (dev builds only). */
export function isCustomMealsPrototypeVariant(variant: string | null) {
  return (
    process.env.NODE_ENV !== "production" &&
    CUSTOM_MEALS_PROTOTYPE_VARIANTS.some((item) => item.key === variant)
  );
}

export function LogCustomMealsPrototype({
  variant,
  day,
  dayKeys,
  ingredientForm,
  recipeOptions,
  ingredientOptions,
}: {
  variant: string;
  day: LogDayData;
  dayKeys: string[];
  ingredientForm: IngredientFormDeps;
  recipeOptions: LogMealSelectorOption[];
  ingredientOptions: LogIngredientOption[];
}) {
  // Re-seed from the real day when switching day; variants share one state so switching keeps edits.
  return (
    <PrototypeBody
      key={day.dateKey}
      variant={variant}
      day={day}
      dayKeys={dayKeys}
      ingredientForm={ingredientForm}
      recipeOptions={recipeOptions}
      ingredientOptions={ingredientOptions}
    />
  );
}

function PrototypeBody({
  variant,
  day,
  dayKeys,
  ingredientForm,
  recipeOptions,
  ingredientOptions,
}: {
  variant: string;
  day: LogDayData;
  dayKeys: string[];
  ingredientForm: IngredientFormDeps;
  recipeOptions: LogMealSelectorOption[];
  ingredientOptions: LogIngredientOption[];
}) {
  const state = usePrototypeLogState({ day, ingredientOptions });
  usePlannerPoolDrop(state);

  return (
    <div className="flex flex-col gap-4">
      {variant === "A" ? (
        <VariantASheet
          state={state}
          recipeOptions={recipeOptions}
          dayKey={day.dateKey}
          dayKeys={dayKeys}
          ingredientForm={ingredientForm}
        />
      ) : null}
      <PrototypeStateDump state={state} />
    </div>
  );
}
