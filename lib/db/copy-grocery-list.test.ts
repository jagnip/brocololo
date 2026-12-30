import { beforeEach, describe, expect, it, vi } from "vitest";
import { copyGroceryListToIngredientList } from "./ingredient-lists";

const db = vi.hoisted(() => ({
  shoppingList: { findFirst: vi.fn() },
  ingredientList: { create: vi.fn() },
}));
const transaction = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db/index", () => ({ prisma: { $transaction: transaction } }));

beforeEach(() => {
  vi.resetAllMocks();
  transaction.mockImplementation((run) => run(db));
  db.ingredientList.create.mockResolvedValue({ id: "saved" });
});

describe("copyGroceryListToIngredientList", () => {
  it("copies distinct accessible catalog items from the owned source", async () => {
    const ingredient = { groceryIngredient: { ingredient: { id: "i", userId: null, logOnly: false } }, shoppingItem: null };
    db.shoppingList.findFirst.mockResolvedValue({ items: [
      ingredient, ingredient,
      { groceryIngredient: null, shoppingItem: { id: "s", userId: "owner" } },
      { groceryIngredient: null, shoppingItem: { id: "private", userId: "other" } },
      { groceryIngredient: { ingredient: { id: "log", userId: "owner", logOnly: true } }, shoppingItem: null },
      { groceryIngredient: null, shoppingItem: null },
    ] });
    await expect(copyGroceryListToIngredientList({ userId: "owner", planId: "plan", name: "Weekly" })).resolves.toEqual({ id: "saved" });
    expect(db.shoppingList.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { planId: "plan", plan: { userId: "owner" } } }));
    expect(db.ingredientList.create).toHaveBeenCalledWith({ data: { userId: "owner", name: "Weekly", items: { create: [{ ingredientId: "i", position: 0 }, { shoppingItemId: "s", position: 1 }] } }, select: { id: true } });
    expect(transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: "RepeatableRead" });
  });

  it("does not create a list when the source is missing or belongs to another user", async () => {
    db.shoppingList.findFirst.mockResolvedValue(null);
    await expect(copyGroceryListToIngredientList({ userId: "other", planId: "plan", name: "Weekly" })).rejects.toThrow("SHOPPING_LIST_NOT_FOUND");
    expect(db.ingredientList.create).not.toHaveBeenCalled();
  });

  it("propagates a failed nested create", async () => {
    db.shoppingList.findFirst.mockResolvedValue({ items: [] });
    db.ingredientList.create.mockRejectedValue(new Error("write failed"));
    await expect(copyGroceryListToIngredientList({ userId: "owner", planId: "plan", name: "Weekly" })).rejects.toThrow("write failed");
  });
});
