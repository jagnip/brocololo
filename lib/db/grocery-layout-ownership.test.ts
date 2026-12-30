import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveShoppingLayoutPreset, setShoppingListActiveLayoutPresetForList } from "./shopping-list";

const db = vi.hoisted(() => ({
  shoppingList: { findFirst: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
  shoppingLayoutPreset: { findFirst: vi.fn(), create: vi.fn() },
  shoppingLayoutPresetCategory: { deleteMany: vi.fn(), createMany: vi.fn() },
  ingredientCategory: { findMany: vi.fn() },
  user: { update: vi.fn() },
}));

vi.mock("@/lib/db/index", () => ({
  prisma: { ...db, $transaction: (run: (tx: typeof db) => unknown) => run(db) },
}));

beforeEach(() => {
  vi.resetAllMocks();
  db.shoppingList.findFirst.mockResolvedValue({ id: "list", planId: "plan" });
  db.shoppingList.findUnique.mockResolvedValue({ id: "list", planId: "plan", plan: { userId: "owner" } });
  db.ingredientCategory.findMany.mockResolvedValue([]);
  db.shoppingLayoutPreset.create.mockResolvedValue({ id: "new", isBuiltIn: false });
});

describe("layout ownership", () => {
  it("creates a new owned layout instead of looking up a global name", async () => {
    await saveShoppingLayoutPreset({ userId: "owner", planId: "plan", presetName: "Store", orderedCategoryIds: [] });
    expect(db.shoppingLayoutPreset.findFirst).not.toHaveBeenCalled();
    expect(db.shoppingLayoutPreset.create).toHaveBeenCalledWith(expect.objectContaining({ data: { name: "Store", ownerId: "owner" } }));
    expect(db.user.update).toHaveBeenCalledWith({ where: { id: "owner" }, data: { activeShoppingLayoutPresetId: "new" } });
    expect(db.shoppingList.update).toHaveBeenCalledWith({ where: { id: "list" }, data: { activeLayoutPresetId: "new" } });
  });

  it("reserves Default regardless of casing or surrounding whitespace", async () => {
    await expect(saveShoppingLayoutPreset({ userId: "owner", planId: "plan", presetName: " default ", orderedCategoryIds: [] })).rejects.toThrow("SHOPPING_LAYOUT_PRESET_NAME_TAKEN");
    expect(db.shoppingLayoutPreset.create).not.toHaveBeenCalled();
  });

  it("only selects layouts belonging to the list owner or the built-in", async () => {
    db.shoppingLayoutPreset.findFirst.mockResolvedValue(null);
    await expect(setShoppingListActiveLayoutPresetForList({ shoppingListId: "list", presetId: "other" })).rejects.toThrow("SHOPPING_LAYOUT_PRESET_NOT_FOUND");
    expect(db.shoppingLayoutPreset.findFirst).toHaveBeenCalledWith({ where: { id: "other", OR: [{ ownerId: "owner" }, { isBuiltIn: true }] }, select: { id: true } });
    expect(db.shoppingList.update).not.toHaveBeenCalled();
  });
});
