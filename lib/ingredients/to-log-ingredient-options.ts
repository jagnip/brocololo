import type { LogIngredientOption } from "@/components/log/log-ingredients-form";
import type { IngredientType } from "@/types/ingredient";

/** Maps catalog ingredients to the shape expected by meal/log ingredient editors. */
export function ingredientsToLogIngredientOptions(
  ingredients: IngredientType[],
): LogIngredientOption[] {
  return ingredients.map((ingredient) => ({
    id: ingredient.id,
    name: ingredient.name,
    brand: ingredient.brand,
    descriptor: ingredient.descriptor,
    icon: ingredient.icon,
    category: { name: ingredient.category?.name ?? "" },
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
}

export function referencedLogOnlyIngredientOptions(
  entries: Array<{ ingredients: Array<{ ingredient: {
    id: string; name: string; logOnly: boolean; calories: number; proteins: number;
    fats: number; carbs: number; unitConversions: Array<{ unitId: string; gramsPerUnit: number }>;
  } | null }> }>,
  units: Array<{ id: string; name: string; namePlural: string | null }>,
  gramsUnitId: string,
): LogIngredientOption[] {
  const options = new Map<string, LogIngredientOption>();
  for (const entry of entries) {
    for (const row of entry.ingredients) {
      const ingredient = row.ingredient;
      if (!ingredient?.logOnly) continue;
      options.set(ingredient.id, {
        id: ingredient.id,
        logOnly: true,
        name: ingredient.name,
        brand: null,
        descriptor: "log only",
        category: null,
        defaultUnitId: gramsUnitId,
        calories: ingredient.calories,
        proteins: ingredient.proteins,
        fats: ingredient.fats,
        carbs: ingredient.carbs,
        unitConversions: ingredient.unitConversions.flatMap((conversion) => {
          const unit = units.find((item) => item.id === conversion.unitId);
          return unit ? [{ unitId: unit.id, unitName: unit.name, unitNamePlural: unit.namePlural, gramsPerUnit: conversion.gramsPerUnit }] : [];
        }),
      });
    }
  }
  return [...options.values()];
}
