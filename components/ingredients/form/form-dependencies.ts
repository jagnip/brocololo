import { readdir } from "node:fs/promises";
import path from "node:path";
import {
  getGramsUnit,
  getIngredientCategories,
  getIngredientBySlug,
} from "@/lib/db/ingredients";
import { getUnits } from "@/lib/db/units";
import { requireUser } from "@/lib/auth/session";

// App placeholders that live beside ingredient icons but must not be picked for ingredients.
const NON_INGREDIENT_ICONS = new Set(["fallback.svg", "custom-meal.svg"]);

export async function getIngredientIconOptions() {
  const iconDirectory = path.join(process.cwd(), "public", "icons", "ingredients");
  const files = await readdir(iconDirectory);

  return files
    .filter((file) => file.endsWith(".svg") && !NON_INGREDIENT_ICONS.has(file))
    .sort((a, b) => a.localeCompare(b));
}

// Share ingredient-form dependencies between page and dialog contexts.
export async function getIngredientFormDependencies() {
  const [categories, units, gramsUnit, iconOptions] = await Promise.all([
    getIngredientCategories(),
    getUnits(),
    getGramsUnit(),
    getIngredientIconOptions(),
  ]);

  if (!gramsUnit) {
    throw new Error("Required unit 'g' is missing from database");
  }

  return {
    categories,
    units,
    gramsUnitId: gramsUnit.id,
    iconOptions,
  };
}

export async function getIngredientBySlugOrNull(ingredientSlug?: string) {
  if (!ingredientSlug) {
    return null;
  }

  const { id: userId } = await requireUser();
  return getIngredientBySlug(userId, ingredientSlug);
}
