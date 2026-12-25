import { beforeEach, describe, expect, it, vi } from "vitest";
import { createShoppingItemSchema } from "@/lib/validations/shopping-item";
import {
  createShoppingItem,
  deleteShoppingItem,
  getShoppingItem,
  getShoppingItems,
  updateShoppingItem,
} from "./shopping-items";

const db = vi.hoisted(() => ({
  shoppingItem: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    deleteMany: vi.fn(),
  },
  ingredientCategory: { findFirst: vi.fn() },
  unit: { findUnique: vi.fn() },
}));

vi.mock("@/lib/db/index", () => ({
  prisma: { ...db, $transaction: (run: (tx: typeof db) => unknown) => run(db) },
}));

const payload = createShoppingItemSchema.parse({ name: "Soap", categoryId: "cleaning" });

beforeEach(() => {
  vi.resetAllMocks();
  db.ingredientCategory.findFirst.mockResolvedValue({ id: "cleaning" });
  db.shoppingItem.updateMany.mockResolvedValue({ count: 1 });
  db.shoppingItem.deleteMany.mockResolvedValue({ count: 1 });
});

describe("shopping item visibility", () => {
  it("combines public-or-own visibility with search and category filters", async () => {
    await getShoppingItems("owner", { q: " soap ", categorySlug: " cleaning " });
    expect(db.shoppingItem.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        AND: [{ OR: [{ userId: null }, { userId: "owner" }] }],
        category: { slug: "cleaning" },
        OR: [
          { name: { contains: "soap", mode: "insensitive" } },
          { brand: { contains: "soap", mode: "insensitive" } },
          { descriptor: { contains: "soap", mode: "insensitive" } },
        ],
      },
    }));
  });

  it("scopes individual reads to public or own items", async () => {
    await getShoppingItem("owner", "soap");
    expect(db.shoppingItem.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "soap", OR: [{ userId: null }, { userId: "owner" }] },
    }));
  });

  it.each([null, "owner"])("creates an item with owner %s", async (userId) => {
    await createShoppingItem(userId, payload);
    expect(db.shoppingItem.create).toHaveBeenCalledWith(expect.objectContaining({
      data: { userId, ...payload },
    }));
  });

  it.each([false, true])("restricts writes to own private items and admin public access (%s)", async (isAdmin) => {
    await updateShoppingItem("owner", "soap", payload, isAdmin);
    await deleteShoppingItem("owner", "soap", isAdmin);
    const where = {
      id: "soap",
      OR: [{ userId: "owner" }, ...(isAdmin ? [{ userId: null }] : [])],
    };
    expect(db.shoppingItem.updateMany).toHaveBeenCalledWith({ where, data: payload });
    expect(db.shoppingItem.deleteMany).toHaveBeenCalledWith({ where });
  });

  it("denies unauthorized or missing updates and deletes", async () => {
    db.shoppingItem.updateMany.mockResolvedValue({ count: 0 });
    db.shoppingItem.deleteMany.mockResolvedValue({ count: 0 });
    await expect(updateShoppingItem("owner", "other", payload)).rejects.toThrow("SHOPPING_ITEM_NOT_FOUND");
    await expect(deleteShoppingItem("owner", "other")).rejects.toThrow("SHOPPING_ITEM_NOT_FOUND");
    expect(db.shoppingItem.findUniqueOrThrow).not.toHaveBeenCalled();
  });

  it("still validates shopping category applicability and unit references", async () => {
    db.ingredientCategory.findFirst.mockResolvedValue(null);
    await expect(createShoppingItem(null, payload)).rejects.toThrow("SHOPPING_ITEM_CATEGORY_NOT_FOUND");
    expect(db.shoppingItem.create).not.toHaveBeenCalled();
    db.ingredientCategory.findFirst.mockResolvedValue({ id: "cleaning" });
    db.unit.findUnique.mockResolvedValue(null);
    await expect(createShoppingItem(null, { ...payload, defaultUnitId: "missing" })).rejects.toThrow("SHOPPING_ITEM_UNIT_NOT_FOUND");
  });
});
