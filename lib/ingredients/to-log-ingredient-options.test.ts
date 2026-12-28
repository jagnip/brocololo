import { describe, expect, it } from "vitest";
import { referencedLogOnlyIngredientOptions } from "@/lib/ingredients/to-log-ingredient-options";

describe("referencedLogOnlyIngredientOptions", () => {
  it("preserves referenced one-off ingredients and their units without adding catalog rows or duplicates", () => {
    const ingredient = {
      id: "one-off", name: "Snack", logOnly: true, calories: 200,
      proteins: 4, fats: 2, carbs: 10,
      unitConversions: [{ unitId: "g", gramsPerUnit: 1 }, { unitId: "ml", gramsPerUnit: 1 }],
    };
    const options = referencedLogOnlyIngredientOptions(
      [{ ingredients: [{ ingredient }, { ingredient }, { ingredient: { ...ingredient, id: "catalog", logOnly: false } }, { ingredient: null }] }],
      [{ id: "g", name: "g", namePlural: null }, { id: "ml", name: "ml", namePlural: null }],
      "g",
    );
    expect(options).toEqual([{
      id: "one-off", name: "Snack", logOnly: true, brand: null,
      descriptor: "log only", category: null, defaultUnitId: "g",
      calories: 200, proteins: 4, fats: 2, carbs: 10,
      unitConversions: [
        { unitId: "g", unitName: "g", unitNamePlural: null, gramsPerUnit: 1 },
        { unitId: "ml", unitName: "ml", unitNamePlural: null, gramsPerUnit: 1 },
      ],
    }]);
  });
});
