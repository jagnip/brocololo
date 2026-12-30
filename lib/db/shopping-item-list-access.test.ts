import { beforeEach, describe, expect, it, vi } from "vitest";
import { addShoppingItemToList } from "./ingredient-lists";
import { updateShoppingListItems } from "./shopping-list";

const db = vi.hoisted(() => ({
  ingredientList: { findFirst: vi.fn() },
  ingredientListItem: { create: vi.fn() },
  shoppingList: { findFirst: vi.fn() },
  shoppingItem: { findFirst: vi.fn(), findMany: vi.fn() },
  shoppingItemUserCustomization: { findMany: vi.fn() },
  shoppingListItem: {
    findMany: vi.fn(),
    groupBy: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
  },
  ingredient: { findMany: vi.fn() },
}));

vi.mock("@/lib/db/index", () => ({
  prisma: { ...db, $transaction: (run: (tx: typeof db) => unknown) => run(db) },
}));

beforeEach(() => {
  vi.resetAllMocks();
  db.ingredientList.findFirst.mockResolvedValue({ id: "saved" });
  db.shoppingList.findFirst.mockResolvedValue({ id: "groceries", planId: "plan" });
  db.shoppingItem.findFirst.mockResolvedValue({ id: "public" });
  db.shoppingItem.findMany.mockResolvedValue([{ id: "public", categoryId: "cleaning" }]);
  db.ingredientListItem.create.mockResolvedValue({ shoppingItem: { id: "public", userId: null, supermarketUrl: "https://shared.example", additionalInfo: "shared", substitutionNote: null } });
  db.shoppingItemUserCustomization.findMany.mockResolvedValue([{ shoppingItemId: "public", supermarketUrl: null, additionalInfo: "personal", substitutionNote: null }]);
  db.ingredient.findMany.mockResolvedValue([]);
  db.shoppingListItem.findMany.mockImplementation(async ({ where }) =>
    where.id.in.map((id: string) => ({ id, ingredientCategoryId: "cleaning" })),
  );
  db.shoppingListItem.groupBy.mockResolvedValue([]);
});

const row = {
  ingredientId: null,
  shoppingItemId: "public",
  ingredientCategoryId: "untrusted",
  displayLabel: "Soap",
  unitId: null,
  amount: null,
  additionalInfo: null,
  substitutionsAllowed: false,
  substitutionNote: null,
};

describe("public shopping items in lists", () => {
  it("allows public or own shopping items in an owned saved list", async () => {
    const result = await addShoppingItemToList({ userId: "owner", listId: "saved", shoppingItemId: "public" });
    expect(result.shoppingItem).toEqual(expect.objectContaining({ supermarketUrl: null, additionalInfo: "personal" }));
    expect(db.shoppingItem.findFirst).toHaveBeenCalledWith({
      where: { id: "public", OR: [{ userId: null }, { userId: "owner" }] },
      select: { id: true },
    });
    expect(db.ingredientListItem.create).toHaveBeenCalled();
  });

  it("rejects another user's private item in saved lists", async () => {
    db.shoppingItem.findFirst.mockResolvedValue(null);
    await expect(addShoppingItemToList({ userId: "owner", listId: "saved", shoppingItemId: "other" })).rejects.toThrow("SHOPPING_ITEM_NOT_FOUND");
    expect(db.ingredientListItem.create).not.toHaveBeenCalled();
  });

  it("still requires saved-list ownership", async () => {
    db.ingredientList.findFirst.mockResolvedValue(null);
    await expect(addShoppingItemToList({ userId: "owner", listId: "other", shoppingItemId: "public" })).rejects.toThrow("INGREDIENT_LIST_NOT_FOUND");
    expect(db.shoppingItem.findFirst).not.toHaveBeenCalled();
  });

  it.each(["create", "update"])("accepts public items on grocery %s with the canonical category", async (mode) => {
    await updateShoppingListItems({
      userId: "owner", planId: "plan",
      itemsToCreate: mode === "create" ? [row] : [],
      itemsToUpdate: mode === "update" ? [{ id: "row", ...row }] : [],
      itemIdsToDelete: [],
    });
    expect(db.shoppingItem.findMany).toHaveBeenCalledWith({
      where: { id: { in: ["public"] }, OR: [{ userId: null }, { userId: "owner" }] },
      select: { id: true, categoryId: true },
    });
    if (mode === "create") {
      expect(db.shoppingListItem.createMany).toHaveBeenCalledWith({ data: [expect.objectContaining({ shoppingItemId: "public", ingredientCategoryId: "cleaning" })] });
    } else {
      expect(db.shoppingListItem.update).toHaveBeenCalledWith({ where: { id: "row" }, data: expect.objectContaining({ shoppingItemId: "public", ingredientCategoryId: "cleaning" }) });
    }
  });

  it.each(["create", "update"])("rejects invisible shopping items on grocery %s", async (mode) => {
    db.shoppingItem.findMany.mockResolvedValue([]);
    await expect(updateShoppingListItems({
      userId: "owner", planId: "plan",
      itemsToCreate: mode === "create" ? [row] : [],
      itemsToUpdate: mode === "update" ? [{ id: "row", ...row }] : [],
      itemIdsToDelete: [],
    })).rejects.toThrow("SHOPPING_ITEM_NOT_FOUND");
    expect(db.shoppingListItem.createMany).not.toHaveBeenCalled();
    expect(db.shoppingListItem.update).not.toHaveBeenCalled();
  });

  it("rejects a log-only or inaccessible ingredient before creating grocery profiles", async () => {
    await expect(updateShoppingListItems({
      userId: "owner", planId: "plan",
      itemsToCreate: [{ ...row, shoppingItemId: null, ingredientId: "log-only" }],
      itemsToUpdate: [], itemIdsToDelete: [],
    })).rejects.toThrow("INGREDIENT_NOT_FOUND");
    expect(db.ingredient.findMany).toHaveBeenCalledWith({
      where: { id: { in: ["log-only"] }, logOnly: false, OR: [{ userId: null }, { userId: "owner" }] },
      select: { id: true, categoryId: true },
    });
    expect(db.shoppingListItem.createMany).not.toHaveBeenCalled();
  });
});
