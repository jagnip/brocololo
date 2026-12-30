import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateShoppingListForPlan } from "./shopping-list";

const { db, getPlan, transformRows } = vi.hoisted(() => ({
  db: {
    shoppingLayoutPreset: { findFirst: vi.fn(), findMany: vi.fn() },
    shoppingLayoutPresetCategory: { deleteMany: vi.fn(), createMany: vi.fn() },
    ingredientCategory: { findMany: vi.fn() },
    user: { findUnique: vi.fn() },
    shoppingList: { upsert: vi.fn() },
    shoppingListItem: { deleteMany: vi.fn(), createMany: vi.fn() },
    groceryIngredient: { findMany: vi.fn() },
    ingredient: { findMany: vi.fn() },
    unit: { findUnique: vi.fn() },
  },
  getPlan: vi.fn(),
  transformRows: vi.fn(),
}));

vi.mock("@/lib/db/index", () => ({
  prisma: { ...db, $transaction: (run: (tx: typeof db) => unknown) => run(db) },
}));
vi.mock("@/lib/db/planner", () => ({ getPlanForGroceries: getPlan }));
vi.mock("@/lib/groceries/helpers", () => ({ transformPlanToShoppingListRows: transformRows }));
vi.mock("@/lib/db/ingredients", () => ({ getIngredientCustomizationMap: vi.fn().mockResolvedValue(new Map()) }));

beforeEach(() => {
  vi.clearAllMocks();
  getPlan.mockResolvedValue({ slots: [], batches: [], familyMembers: [] });
  db.shoppingLayoutPreset.findFirst.mockResolvedValue({ id: "default" });
  db.ingredientCategory.findMany.mockResolvedValue([{ id: "category" }]);
  db.user.findUnique.mockResolvedValue({ activeShoppingLayoutPreset: { id: "owned", ownerId: "owner" } });
  db.shoppingList.upsert.mockResolvedValue({ id: "list" });
  db.unit.findUnique.mockResolvedValue({ id: "gram" });
  db.ingredient.findMany.mockResolvedValue([{ id: "ingredient", userId: "owner" }]);
  db.groceryIngredient.findMany.mockResolvedValue([{ id: "grocery", ingredientId: "ingredient" }]);
});

describe("shopping list generation", () => {
  it.each([false, true])("does not rebuild custom layouts when rows are present: %s", async (hasRows) => {
    transformRows.mockReturnValue(hasRows ? [{
      ingredientId: "ingredient",
      ingredientCategoryId: "category",
      categorySortOrder: 0,
      ingredientName: "Apple",
      unitId: null,
      unitName: "g",
      amount: 1,
      recipeNames: [],
    }] : []);

    await expect(generateShoppingListForPlan("owner", "plan")).resolves.toEqual({ ok: true, shoppingListId: "list" });
    expect(db.shoppingLayoutPreset.findMany).not.toHaveBeenCalled();
    expect(db.shoppingLayoutPresetCategory.deleteMany).toHaveBeenCalledTimes(1);
    expect(db.shoppingLayoutPresetCategory.deleteMany).toHaveBeenCalledWith({ where: { presetId: "default" } });
    expect(db.shoppingList.upsert).toHaveBeenCalledWith(expect.objectContaining({
      create: { planId: "plan", activeLayoutPresetId: "owned" },
    }));
  });
});
