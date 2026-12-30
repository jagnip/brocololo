import { prisma } from "@/lib/db/index";
import type { ShoppingItemPayload } from "@/lib/validations/shopping-item";

type GroceryValues = Pick<ShoppingItemPayload, "supermarketUrl" | "additionalInfo" | "substitutionNote">;

export async function resolveShoppingItemCustomizations<T extends GroceryValues & { id: string; userId: string | null }>(userId: string, items: T[]): Promise<T[]> {
  const ids = items.filter((item) => item.userId === null).map((item) => item.id);
  if (!ids.length) return items;
  const customizations = await prisma.shoppingItemUserCustomization.findMany({
    where: { userId, shoppingItemId: { in: ids } },
  });
  const byId = new Map(customizations.map((item) => [item.shoppingItemId, item]));
  return items.map((item) => {
    if (item.userId !== null) return item;
    const customization = byId.get(item.id);
    return { ...item, supermarketUrl: customization?.supermarketUrl ?? null, additionalInfo: customization?.additionalInfo ?? null, substitutionNote: customization?.substitutionNote ?? null };
  });
}

async function saveCustomization(tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0], userId: string, shoppingItemId: string, values: GroceryValues) {
  if (!values.supermarketUrl && !values.additionalInfo && !values.substitutionNote) {
    await tx.shoppingItemUserCustomization.deleteMany({ where: { userId, shoppingItemId } });
  } else {
    await tx.shoppingItemUserCustomization.upsert({
      where: { userId_shoppingItemId: { userId, shoppingItemId } },
      create: { userId, shoppingItemId, ...values },
      update: values,
    });
  }
}

const shoppingItemInclude = {
  category: { select: { id: true, name: true, slug: true, sortOrder: true } },
  defaultUnit: { select: { id: true, name: true, namePlural: true } },
} as const;

async function validateReferences(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  input: ShoppingItemPayload,
) {
  const [category, unit] = await Promise.all([
    tx.ingredientCategory.findFirst({
      where: { id: input.categoryId, applicability: { has: "SHOPPING_ITEM" } },
      select: { id: true },
    }),
    input.defaultUnitId
      ? tx.unit.findUnique({ where: { id: input.defaultUnitId }, select: { id: true } })
      : null,
  ]);

  if (!category) throw new Error("SHOPPING_ITEM_CATEGORY_NOT_FOUND");
  if (input.defaultUnitId && !unit) throw new Error("SHOPPING_ITEM_UNIT_NOT_FOUND");
}

export async function getShoppingItems(
  userId: string,
  filters?: { q?: string; categorySlug?: string },
) {
  const q = filters?.q?.trim();
  const categorySlug = filters?.categorySlug?.trim();
  const items = await prisma.shoppingItem.findMany({
    where: {
      AND: [{ OR: [{ userId: null }, { userId }] }],
      ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { brand: { contains: q, mode: "insensitive" } },
              { descriptor: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: shoppingItemInclude,
    orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
  });
  return resolveShoppingItemCustomizations(userId, items);
}

export async function getShoppingItemCategories() {
  return prisma.ingredientCategory.findMany({
    where: { applicability: { has: "SHOPPING_ITEM" } },
    orderBy: { sortOrder: "asc" },
  });
}

export async function getShoppingItem(userId: string, shoppingItemId: string) {
  const item = await prisma.shoppingItem.findFirst({
    where: { id: shoppingItemId, OR: [{ userId: null }, { userId }] },
    include: shoppingItemInclude,
  });
  return item ? (await resolveShoppingItemCustomizations(userId, [item]))[0] : null;
}

export async function createShoppingItem(userId: string | null, input: ShoppingItemPayload, editorId?: string) {
  return prisma.$transaction(async (tx) => {
    await validateReferences(tx, input);
    const { supermarketUrl, additionalInfo, substitutionNote, ...details } = input;
    const values = { supermarketUrl, additionalInfo, substitutionNote };
    if (userId === null && !editorId) throw new Error("SHOPPING_ITEM_EDITOR_REQUIRED");
    const item = await tx.shoppingItem.create({
      data: { userId, ...details, ...(userId === null ? {} : values) },
      include: shoppingItemInclude,
    });
    if (userId === null && editorId) await saveCustomization(tx, editorId, item.id, values);
    return userId === null ? { ...item, ...values } : item;
  });
}

export async function updateShoppingItem(
  userId: string,
  shoppingItemId: string,
  input: ShoppingItemPayload,
  isAdmin = false,
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.shoppingItem.findFirst({ where: { id: shoppingItemId, OR: [{ userId: null }, { userId }] } });
    if (!existing) throw new Error("SHOPPING_ITEM_NOT_FOUND");
    const { supermarketUrl, additionalInfo, substitutionNote, ...details } = input;
    if (existing.userId === null) {
      if (!isAdmin && (details.name !== existing.name || details.brand !== existing.brand || details.descriptor !== existing.descriptor || details.icon !== existing.icon || details.categoryId !== existing.categoryId || (details.defaultAmount ?? null) !== existing.defaultAmount || details.defaultUnitId !== existing.defaultUnitId)) {
        throw new Error("SHOPPING_ITEM_FORBIDDEN");
      }
      if (isAdmin) {
        await validateReferences(tx, input);
        const updated = await tx.shoppingItem.updateMany({ where: { id: shoppingItemId, userId: null }, data: details });
        if (!updated.count) throw new Error("SHOPPING_ITEM_NOT_FOUND");
      }
      await saveCustomization(tx, userId, shoppingItemId, { supermarketUrl, additionalInfo, substitutionNote });
      const item = await tx.shoppingItem.findUniqueOrThrow({ where: { id: shoppingItemId }, include: shoppingItemInclude });
      return { ...item, supermarketUrl, additionalInfo, substitutionNote };
    }
    await validateReferences(tx, input);
    const updated = await tx.shoppingItem.updateMany({
      where: {
        id: shoppingItemId,
        OR: [{ userId }, ...(isAdmin ? [{ userId: null }] : [])],
      },
      data: input,
    });
    if (updated.count === 0) throw new Error("SHOPPING_ITEM_NOT_FOUND");
    return tx.shoppingItem.findUniqueOrThrow({
      where: { id: shoppingItemId },
      include: shoppingItemInclude,
    });
  });
}

export async function deleteShoppingItem(userId: string, shoppingItemId: string, isAdmin = false) {
  const deleted = await prisma.shoppingItem.deleteMany({
    where: {
      id: shoppingItemId,
      OR: [{ userId }, ...(isAdmin ? [{ userId: null }] : [])],
    },
  });
  if (deleted.count === 0) throw new Error("SHOPPING_ITEM_NOT_FOUND");
}
