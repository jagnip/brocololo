"use client";

// PROTOTYPE: in-memory Log state for the custom-meals prototype. No persistence, no server calls.

import { useMemo, useState } from "react";
import type { LogDayData, PlannerPoolCardData } from "@/lib/log/view-model";
import type { LogMealSelectorOption } from "@/lib/log/meal-selector-options";
import type { LogIngredientOption } from "@/components/log/log-ingredient-rows";
import type { IngredientFormValues } from "@/lib/validations/ingredient";

export type ProtoUnit = {
  unitId: string;
  name: string;
  namePlural?: string | null;
  gramsPerUnit: number;
};

export type ProtoIngredient = {
  id: string;
  name: string;
  brand: string | null;
  descriptor: string | null;
  calories: number;
  fats: number;
  carbs: number;
  proteins: number;
  /** `log-only` lives only in this log; `catalog` is a Catalog ingredient. */
  source: "catalog" | "log-only";
  /** True when created from Log during this prototype session. */
  createdHere: boolean;
  units: ProtoUnit[];
  defaultUnitId: string | null;
  categoryName?: string | null;
  icon?: string | null;
};

/** Catalog form dependencies the Log page already loads (categories, units, icons). */
export type IngredientFormDeps = {
  categories: Array<{ id: string; name: string }>;
  units: Array<{ id: string; name: string; namePlural: string | null }>;
  gramsUnitId: string;
  iconOptions: string[];
};

export type ProtoRow = {
  key: string;
  ingredientId: string;
  unitId: string;
  amount: number | null;
};

export type ProtoMeal = {
  id: string;
  kind: "recipe" | "custom";
  /** Recipe meals keep the recipe name; custom meals use `name` (null → "Custom lunch"). */
  recipeName: string | null;
  name: string | null;
  rows: ProtoRow[];
  imageUrl: string | null;
  slug: string | null;
};

export type ProtoSlot = {
  mealType: LogDayData["slots"][number]["mealType"];
  label: LogDayData["slots"][number]["label"];
  meals: ProtoMeal[];
};

export type ProtoMacros = {
  calories: number;
  fats: number;
  carbs: number;
  proteins: number;
};

/** Log-only ingredient: just what a food label gives, per 100 g. */
export type IngredientDraft = {
  name: string;
  calories: string;
  fats: string;
  carbs: string;
  proteins: string;
};

export const LOG_ONLY_UNITS: ProtoUnit[] = [
  { unitId: "proto-g", name: "g", gramsPerUnit: 1 },
  { unitId: "proto-ml", name: "ml", gramsPerUnit: 1 },
];

let idCounter = 0;
export function protoId(prefix: string) {
  idCounter += 1;
  return `${prefix}-${idCounter}-${Math.random().toString(36).slice(2, 6)}`;
}

export function defaultCustomName(label: ProtoSlot["label"]) {
  return `Custom ${label.toLowerCase()}`;
}

export function mealTitle(meal: ProtoMeal, label: ProtoSlot["label"]) {
  if (meal.kind === "recipe") return meal.recipeName ?? "Recipe";
  return meal.name?.trim() || defaultCustomName(label);
}

function toIngredient(option: LogIngredientOption): ProtoIngredient {
  return {
    id: option.id,
    name: option.name,
    brand: option.brand,
    descriptor: option.descriptor ?? null,
    calories: option.calories,
    fats: option.fats,
    carbs: option.carbs,
    proteins: option.proteins,
    source: "catalog",
    createdHere: false,
    units: option.unitConversions.map((conversion) => ({
      unitId: conversion.unitId,
      name: conversion.unitName,
      namePlural: conversion.unitNamePlural,
      gramsPerUnit: conversion.gramsPerUnit,
    })),
    defaultUnitId: option.defaultUnitId,
    categoryName: option.category?.name ?? null,
  };
}

function seedSlots(day: LogDayData): ProtoSlot[] {
  return day.slots.map((slot) => ({
    mealType: slot.mealType,
    label: slot.label,
    meals: slot.recipes.map((recipe) => {
      const isDefaultCustomTitle =
        recipe.cardKind !== "recipe" && recipe.title.startsWith("Custom ");
      return {
        id: protoId("meal"),
        kind: recipe.cardKind === "recipe" ? "recipe" : "custom",
        recipeName: recipe.cardKind === "recipe" ? recipe.title : null,
        name:
          recipe.cardKind === "recipe" || isDefaultCustomTitle
            ? null
            : recipe.title,
        rows: (recipe.ingredients ?? [])
          .filter((row) => row.ingredientId && row.unitId)
          .map((row) => ({
            key: protoId("row"),
            ingredientId: row.ingredientId as string,
            unitId: row.unitId as string,
            amount: row.amount,
          })),
        imageUrl: recipe.imageUrl,
        slug: recipe.slug,
      } satisfies ProtoMeal;
    }),
  }));
}

export function usePrototypeLogState({
  day,
  ingredientOptions,
}: {
  day: LogDayData;
  ingredientOptions: LogIngredientOption[];
}) {
  const [slots, setSlots] = useState<ProtoSlot[]>(() => seedSlots(day));
  const [extraIngredients, setExtraIngredients] = useState<ProtoIngredient[]>([]);

  const ingredients = useMemo(() => {
    const map = new Map<string, ProtoIngredient>();
    for (const option of ingredientOptions) map.set(option.id, toIngredient(option));
    for (const ingredient of extraIngredients) map.set(ingredient.id, ingredient);
    return map;
  }, [extraIngredients, ingredientOptions]);

  /** Search only offers Catalog ingredients; log-only ones never come back. */
  const catalogIngredients = useMemo(
    () => [...ingredients.values()].filter((item) => item.source === "catalog"),
    [ingredients],
  );

  const updateMeal = (mealId: string, update: (meal: ProtoMeal) => ProtoMeal) => {
    setSlots((prev) =>
      prev.map((slot) => ({
        ...slot,
        meals: slot.meals.map((meal) => (meal.id === mealId ? update(meal) : meal)),
      })),
    );
  };

  const rowFor = (
    ingredientId: string,
    amount: number | null = null,
    unitIdOverride?: string,
  ): ProtoRow => {
    const ingredient = ingredients.get(ingredientId);
    if (unitIdOverride) return { key: protoId("row"), ingredientId, unitId: unitIdOverride, amount };
    const unitId =
      ingredient?.defaultUnitId &&
      ingredient.units.some((unit) => unit.unitId === ingredient.defaultUnitId)
        ? ingredient.defaultUnitId
        : (ingredient?.units[0]?.unitId ?? "proto-g");
    return { key: protoId("row"), ingredientId, unitId, amount };
  };

  const actions = {
    addRecipeMeal(mealType: ProtoSlot["mealType"], option: LogMealSelectorOption) {
      const meal: ProtoMeal = {
        id: protoId("meal"),
        kind: option.kind === "repository" ? "recipe" : "custom",
        recipeName: option.kind === "repository" ? option.name : null,
        name: option.kind === "repository" ? null : option.name,
        rows: option.initialRows.map((row) => ({
          key: protoId("row"),
          ingredientId: row.ingredientId,
          unitId: row.unitId,
          amount: row.amount,
        })),
        imageUrl: option.imageUrl ?? null,
        slug: option.slug ?? null,
      };
      setSlots((prev) =>
        prev.map((slot) =>
          slot.mealType === mealType ? { ...slot, meals: [...slot.meals, meal] } : slot,
        ),
      );
      return meal.id;
    },
    /** Planned meal dropped from the pool: recipe meals keep the recipe; plan ideas become named custom meals. */
    addPlannedMeal(mealType: ProtoSlot["mealType"], item: PlannerPoolCardData) {
      const meal: ProtoMeal = {
        id: protoId("meal"),
        kind: item.sourceRecipeId ? "recipe" : "custom",
        recipeName: item.sourceRecipeId ? item.title : null,
        name: item.sourceRecipeId ? null : item.title,
        rows: item.ingredients.map((row) => ({
          key: protoId("row"),
          ingredientId: row.ingredientId,
          unitId: row.unitId,
          amount: row.amount,
        })),
        imageUrl: item.imageUrl,
        slug: null,
      };
      setSlots((prev) =>
        prev.map((slot) =>
          slot.mealType === mealType ? { ...slot, meals: [...slot.meals, meal] } : slot,
        ),
      );
      return meal.id;
    },
    addCustomMeal(mealType: ProtoSlot["mealType"], name: string | null = null) {
      const meal: ProtoMeal = {
        id: protoId("meal"),
        kind: "custom",
        recipeName: null,
        name,
        rows: [],
        imageUrl: null,
        slug: null,
      };
      setSlots((prev) =>
        prev.map((slot) =>
          slot.mealType === mealType ? { ...slot, meals: [...slot.meals, meal] } : slot,
        ),
      );
      return meal.id;
    },
    /** Inserts a fully edited meal (explicit Save on a new meal). */
    insertMeal(mealType: ProtoSlot["mealType"], meal: ProtoMeal) {
      setSlots((prev) =>
        prev.map((slot) =>
          slot.mealType === mealType ? { ...slot, meals: [...slot.meals, meal] } : slot,
        ),
      );
    },
    /** Explicit Save on an existing meal: replaces its name and rows. */
    saveMeal(mealId: string, patch: Pick<ProtoMeal, "name" | "rows">) {
      updateMeal(mealId, (meal) => ({ ...meal, ...patch }));
    },
    /** Drag a logged meal onto another slot of the same day. */
    moveMeal(mealId: string, targetMealType: ProtoSlot["mealType"]) {
      setSlots((prev) => {
        const meal = prev.flatMap((slot) => slot.meals).find((item) => item.id === mealId);
        if (!meal) return prev;
        return prev.map((slot) => {
          const without = slot.meals.filter((item) => item.id !== mealId);
          return slot.mealType === targetMealType
            ? { ...slot, meals: [...without, meal] }
            : { ...slot, meals: without };
        });
      });
    },
    renameMeal(mealId: string, name: string) {
      updateMeal(mealId, (meal) => ({ ...meal, name: name === "" ? null : name }));
    },
    removeMeal(mealId: string) {
      setSlots((prev) =>
        prev.map((slot) => ({
          ...slot,
          meals: slot.meals.filter((meal) => meal.id !== mealId),
        })),
      );
    },
    /** Same day only in the prototype; log-only ingredients become independent copies. */
    duplicateMeal(mealId: string, targetMealType: ProtoSlot["mealType"]) {
      const source = slots.flatMap((slot) => slot.meals).find((meal) => meal.id === mealId);
      if (!source) return;
      const copies: ProtoIngredient[] = [];
      const rows = source.rows.map((row) => {
        const ingredient = ingredients.get(row.ingredientId);
        if (ingredient?.source === "log-only") {
          const copy = { ...ingredient, id: protoId("log-only") };
          copies.push(copy);
          return { ...row, key: protoId("row"), ingredientId: copy.id };
        }
        return { ...row, key: protoId("row") };
      });
      setExtraIngredients((prev) => [...prev, ...copies]);
      const copy: ProtoMeal = { ...source, id: protoId("meal"), rows };
      setSlots((prev) =>
        prev.map((slot) =>
          slot.mealType === targetMealType
            ? { ...slot, meals: [...slot.meals, copy] }
            : slot,
        ),
      );
    },
    addRow(
      mealId: string,
      ingredientId: string,
      amount: number | null = null,
      unitId?: string,
    ) {
      const row = rowFor(ingredientId, amount, unitId);
      updateMeal(mealId, (meal) => ({ ...meal, rows: [...meal.rows, row] }));
    },
    updateRow(mealId: string, rowKey: string, patch: Partial<ProtoRow>) {
      updateMeal(mealId, (meal) => ({
        ...meal,
        rows: meal.rows.map((row) => (row.key === rowKey ? { ...row, ...patch } : row)),
      }));
    },
    removeRow(mealId: string, rowKey: string) {
      updateMeal(mealId, (meal) => ({
        ...meal,
        rows: meal.rows.filter((row) => row.key !== rowKey),
      }));
    },
    /** Log-only ingredient (valid draft): lives in this log, never in search. */
    createLogOnlyIngredient(draft: IngredientDraft) {
      const ingredient = logOnlyFromDraft(protoId("log-only"), draft);
      setExtraIngredients((prev) => [...prev, ingredient]);
      return { id: ingredient.id, defaultUnitId: ingredient.defaultUnitId };
    },
    /** Fixes a log-only ingredient's name or nutrition in place. */
    updateLogOnlyIngredient(id: string, draft: IngredientDraft) {
      setExtraIngredients((prev) =>
        prev.map((item) => (item.id === id ? logOnlyFromDraft(id, draft) : item)),
      );
    },
    /** Catalog ingredient from the real ingredient form's values. Prototype only: nothing is saved. */
    createCatalogIngredient(values: IngredientFormValues, deps: IngredientFormDeps) {
      const ingredient = ingredientFromFormValues(protoId("catalog"), values, deps);
      setExtraIngredients((prev) => [...prev, ingredient]);
      return { id: ingredient.id, defaultUnitId: ingredient.defaultUnitId };
    },
    /**
     * Saves Catalog form values onto an existing ingredient, in place, so every row keeps pointing
     * at it: promotes a log-only ingredient, or edits a Catalog one. Catalog edits are an in-memory
     * override of the loaded option. Prototype only: nothing is saved.
     */
    saveCatalogIngredient(id: string, values: IngredientFormValues, deps: IngredientFormDeps) {
      const previous = ingredients.get(id);
      const saved = {
        ...ingredientFromFormValues(id, values, deps),
        createdHere: previous?.createdHere ?? false,
      };
      setExtraIngredients((prev) =>
        prev.some((item) => item.id === id)
          ? prev.map((item) => (item.id === id ? saved : item))
          : [...prev, saved],
      );
    },
  };

  const macrosForRows = (rows: ProtoRow[]): ProtoMacros => {
    const totals = { calories: 0, fats: 0, carbs: 0, proteins: 0 };
    for (const row of rows) {
      const ingredient = ingredients.get(row.ingredientId);
      const unit = ingredient?.units.find((item) => item.unitId === row.unitId);
      if (!ingredient || !unit || row.amount == null) continue;
      const multiplier = (row.amount * unit.gramsPerUnit) / 100;
      totals.calories += ingredient.calories * multiplier;
      totals.fats += ingredient.fats * multiplier;
      totals.carbs += ingredient.carbs * multiplier;
      totals.proteins += ingredient.proteins * multiplier;
    }
    return totals;
  };

  const dayMacros = macrosForRows(slots.flatMap((slot) => slot.meals.flatMap((meal) => meal.rows)));

  return {
    slots,
    ingredients,
    catalogIngredients,
    extraIngredients,
    actions,
    macrosForRows,
    dayMacros,
  };
}

function logOnlyFromDraft(id: string, draft: IngredientDraft): ProtoIngredient {
  return {
    id,
    name: draft.name.trim(),
    brand: null,
    descriptor: null,
    calories: Number(draft.calories),
    fats: Number(draft.fats),
    carbs: Number(draft.carbs),
    proteins: Number(draft.proteins),
    source: "log-only",
    createdHere: true,
    units: LOG_ONLY_UNITS,
    defaultUnitId: "proto-g",
    categoryName: null,
  };
}

function ingredientFromFormValues(
  id: string,
  values: IngredientFormValues,
  deps: IngredientFormDeps,
): ProtoIngredient {
  const unitById = new Map(deps.units.map((unit) => [unit.id, unit]));
  return {
    id,
    name: values.name.trim(),
    brand: values.brand ? String(values.brand) : null,
    descriptor: values.descriptor ? String(values.descriptor) : null,
    calories: Number(values.calories),
    fats: Number(values.fats),
    carbs: Number(values.carbs),
    proteins: Number(values.proteins),
    source: "catalog",
    createdHere: true,
    units: values.unitConversions.map((conversion) => {
      const unit = unitById.get(conversion.unitId);
      return {
        unitId: conversion.unitId,
        name: unit?.name ?? "unit",
        namePlural: unit?.namePlural ?? null,
        gramsPerUnit: Number(conversion.gramsPerUnit),
      };
    }),
    defaultUnitId: values.defaultUnitId ?? deps.gramsUnitId,
    categoryName: deps.categories.find((category) => category.id === values.categoryId)?.name ?? null,
    icon: values.icon ?? null,
  };
}

export type PrototypeLogState = ReturnType<typeof usePrototypeLogState>;

/** Adapter to the real Log ingredient option shape used by `LogIngredientRows`. */
export function toLogIngredientOption(ingredient: ProtoIngredient): LogIngredientOption {
  const descriptor =
    ingredient.source === "log-only"
      ? [ingredient.descriptor, "log only"].filter(Boolean).join(", ")
      : ingredient.descriptor;
  return {
    id: ingredient.id,
    name: ingredient.name,
    brand: ingredient.brand,
    descriptor,
    category: ingredient.categoryName ? { name: ingredient.categoryName } : null,
    defaultUnitId: ingredient.defaultUnitId,
    calories: ingredient.calories,
    proteins: ingredient.proteins,
    fats: ingredient.fats,
    carbs: ingredient.carbs,
    unitConversions: ingredient.units.map((unit) => ({
      unitId: unit.unitId,
      gramsPerUnit: unit.gramsPerUnit,
      unitName: unit.name,
      unitNamePlural: unit.namePlural ?? null,
    })),
  };
}
