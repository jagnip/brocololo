import { describe, expect, it } from "vitest";
import { LogMealType } from "@/src/generated/enums";
import {
  buildGroupedPlannerPoolCards,
  buildLogDays,
  type PlannerPoolCardData,
} from "@/lib/log/view-model";
import {
  toPlanIdeaMealOptionId,
  toRepositoryMealOptionId,
} from "@/lib/log/meal-selector-options";

function poolItem(
  overrides: Partial<PlannerPoolCardData> & Pick<PlannerPoolCardData, "planSlotId">,
): PlannerPoolCardData {
  return {
    id: `plan-${overrides.planSlotId}`,
    date: new Date("2026-03-17T00:00:00.000Z"),
    dateKey: "2026-03-17",
    mealType: LogMealType.DINNER,
    mealLabel: "Dinner",
    title: "Chicken curry",
    sourceRecipeId: "recipe-1",
    imageUrl: null,
    ingredients: [],
    ...overrides,
  };
}

describe("buildGroupedPlannerPoolCards", () => {
  it("groups duplicate repository recipes into one card with a count", () => {
    const grouped = buildGroupedPlannerPoolCards([
      poolItem({ planSlotId: "slot-1" }),
      poolItem({ planSlotId: "slot-2", date: new Date("2026-03-18T00:00:00.000Z"), dateKey: "2026-03-18" }),
    ]);

    expect(grouped).toHaveLength(1);
    expect(grouped[0]).toMatchObject({
      id: toRepositoryMealOptionId("recipe-1"),
      planSlotId: "slot-1",
      count: 2,
    });
  });

  it("groups duplicate idea meals by name into one card with a count", () => {
    const grouped = buildGroupedPlannerPoolCards([
      poolItem({
        planSlotId: "slot-1",
        sourceRecipeId: null,
        title: "Pasta from insta",
      }),
      poolItem({
        planSlotId: "slot-2",
        sourceRecipeId: null,
        title: "Pasta from insta",
        date: new Date("2026-03-18T00:00:00.000Z"),
        dateKey: "2026-03-18",
      }),
    ]);

    expect(grouped).toHaveLength(1);
    expect(grouped[0]).toMatchObject({
      id: toPlanIdeaMealOptionId("Pasta from insta"),
      planSlotId: "slot-1",
      title: "Pasta from insta",
      count: 2,
    });
  });

  it("keeps different meals as separate cards", () => {
    const grouped = buildGroupedPlannerPoolCards([
      poolItem({ planSlotId: "slot-1", title: "Meal A", sourceRecipeId: "recipe-a" }),
      poolItem({ planSlotId: "slot-2", title: "Meal B", sourceRecipeId: "recipe-b" }),
    ]);

    expect(grouped).toHaveLength(2);
    expect(grouped.map((item) => item.count)).toEqual([1, 1]);
  });
});

describe("logged custom names", () => {
  it("keeps a custom meal visible after its plan slot is deleted", () => {
    const days = buildLogDays([{
      id: "entry", date: new Date("2026-03-17T00:00:00.000Z"), mealType: LogMealType.DINNER,
      recipes: [{ id: "recipe", planSlotId: null, planSlot: null, sourceRecipe: null, customName: "Family curry" }],
      ingredients: [],
    }]);
    expect(days[0]?.slots.find((slot) => slot.mealType === LogMealType.DINNER)?.recipes[0]).toMatchObject({
      title: "Family curry", cardKind: "custom", planIdeaCustomName: "Family curry", planSlotId: null,
    });
  });

  it("distinguishes unnamed custom meals from deleted recipes and marks log-only rows", () => {
    const days = buildLogDays([{
      id: "entry", date: new Date("2026-03-17T00:00:00.000Z"), mealType: LogMealType.LUNCH,
      recipes: [
        { id: "custom", kind: "CUSTOM", sourceRecipe: null, customName: null },
        { id: "removed", kind: "RECIPE", sourceRecipe: null, customName: null },
      ],
      ingredients: [{ entryRecipeId: "custom", amount: 50, unit: { id: "g", name: "g" }, ingredient: { id: "one", name: "One-off", logOnly: true, calories: 200, proteins: 4, fats: 2, carbs: 10, unitConversions: [{ unitId: "g", gramsPerUnit: 1 }] } }],
    }]);
    const meals = days[0]?.slots.find((slot) => slot.mealType === LogMealType.LUNCH)?.recipes;
    expect(meals).toMatchObject([
      { id: "custom", title: "Custom lunch", cardKind: "custom", calories: 100, ingredients: [{ ingredientId: "one", source: "log-only" }] },
      { id: "removed", title: "Recipe removed", cardKind: "removed" },
    ]);
  });
});
