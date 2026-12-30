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
  shoppingItemUserCustomization: { findMany: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() },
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
  db.shoppingItem.findMany.mockResolvedValue([]);
  db.shoppingItem.findFirst.mockResolvedValue({ id: "soap", userId: "owner", ...payload, defaultAmount: null });
  db.shoppingItem.create.mockResolvedValue({ id: "soap" });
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

  it("creates a private item", async () => {
    await createShoppingItem("owner", payload);
    expect(db.shoppingItem.create).toHaveBeenCalledWith(expect.objectContaining({
      data: { userId: "owner", ...payload },
    }));
  });

  it("creates public grocery values as the creator's customization", async () => {
    await createShoppingItem(null, { ...payload, additionalInfo: "mine" }, "owner");
    expect(db.shoppingItem.create.mock.calls[0][0].data).not.toHaveProperty("additionalInfo");
    expect(db.shoppingItemUserCustomization.upsert).toHaveBeenCalledWith(expect.objectContaining({ create: expect.objectContaining({ userId: "owner", shoppingItemId: "soap", additionalInfo: "mine" }) }));
  });

  it.each([false, true])("saves public grocery values personally (admin: %s)", async (isAdmin) => {
    db.shoppingItem.findFirst.mockResolvedValue({ id: "soap", userId: null, ...payload, defaultAmount: null });
    db.shoppingItem.findUniqueOrThrow.mockResolvedValue({ id: "soap", userId: null, ...payload, additionalInfo: "legacy" });
    const result = await updateShoppingItem("owner", "soap", { ...payload, additionalInfo: "mine" }, isAdmin);
    expect(result.additionalInfo).toBe("mine");
    expect(db.shoppingItemUserCustomization.upsert).toHaveBeenCalledWith(expect.objectContaining({ update: expect.objectContaining({ additionalInfo: "mine" }) }));
    if (!isAdmin) expect(db.shoppingItem.updateMany).not.toHaveBeenCalled();
  });

  it("deletes empty customization and refuses public detail changes for non-admins", async () => {
    db.shoppingItem.findFirst.mockResolvedValue({ id: "soap", userId: null, ...payload, defaultAmount: null });
    await updateShoppingItem("owner", "soap", payload);
    expect(db.shoppingItemUserCustomization.deleteMany).toHaveBeenCalledWith({ where: { userId: "owner", shoppingItemId: "soap" } });
    await expect(updateShoppingItem("owner", "soap", { ...payload, name: "Changed" })).rejects.toThrow("SHOPPING_ITEM_FORBIDDEN");
  });

  it("resolves public values without falling back to shared values", async () => {
    db.shoppingItem.findMany.mockResolvedValue([{ id: "soap", userId: null, ...payload, additionalInfo: "shared" }, { id: "private", userId: "owner", ...payload, additionalInfo: "private" }]);
    db.shoppingItemUserCustomization.findMany.mockResolvedValue([{ shoppingItemId: "soap", supermarketUrl: null, additionalInfo: "mine", substitutionNote: null }]);
    expect(await getShoppingItems("owner")).toEqual([expect.objectContaining({ additionalInfo: "mine" }), expect.objectContaining({ additionalInfo: "private" })]);
    db.shoppingItemUserCustomization.findMany.mockResolvedValue([]);
    expect((await getShoppingItems("owner"))[0].additionalInfo).toBeNull();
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
    db.shoppingItem.findFirst.mockResolvedValue(null);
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
