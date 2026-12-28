"use client";

// PROTOTYPE: small helpers for the Log custom-meals prototype.

import type { PrototypeLogState, ProtoMacros } from "./use-prototype-log-state";

export function formatMacros(macros: ProtoMacros) {
  return `${macros.calories.toFixed(0)} kcal · ${macros.fats.toFixed(1)} g fat · ${macros.carbs.toFixed(1)} g carbs · ${macros.proteins.toFixed(1)} g protein`;
}

/** Case-insensitive contains match, capped so long Catalogs stay quick on phones. */
export function searchByName<T extends { name: string }>(
  items: T[],
  query: string,
  limit = 20,
) {
  const needle = query.trim().toLowerCase();
  if (!needle) return items.slice(0, limit);
  return items.filter((item) => item.name.toLowerCase().includes(needle)).slice(0, limit);
}

/** Rule 5 of prototyping: show the full state so changes are visible. */
export function PrototypeStateDump({ state }: { state: PrototypeLogState }) {
  const readable = state.slots.map((slot) => ({
    slot: slot.label,
    meals: slot.meals.map((meal) => ({
      kind: meal.kind,
      name: meal.kind === "recipe" ? meal.recipeName : meal.name,
      rows: meal.rows.map((row) => {
        const ingredient = state.ingredients.get(row.ingredientId);
        const unit = ingredient?.units.find((item) => item.unitId === row.unitId);
        return `${row.amount ?? "?"} ${unit?.name ?? "?"} ${ingredient?.name ?? "?"} (${ingredient?.source ?? "?"})`;
      }),
    })),
  }));
  return (
    <details className="rounded-md border p-4">
      <summary className="type-caption cursor-pointer text-muted-foreground">
        Prototype state (in memory, nothing is saved)
      </summary>
      <pre className="type-caption mt-3 overflow-x-auto whitespace-pre-wrap">
        {JSON.stringify(
          {
            day: formatMacros(state.dayMacros),
            slots: readable,
            createdIngredients: state.extraIngredients.map((item) => ({
              name: item.name,
              source: item.source,
              category: item.categoryName,
              icon: item.icon ?? null,
            })),
          },
          null,
          2,
        )}
      </pre>
    </details>
  );
}
