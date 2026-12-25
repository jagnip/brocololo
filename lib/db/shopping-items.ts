import { prisma } from "@/lib/db/index";
import type { ShoppingItemPayload } from "@/lib/validations/shopping-item";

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
  return prisma.shoppingItem.findMany({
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
}

export async function getShoppingItemCategories() {
  return prisma.ingredientCategory.findMany({
    where: { applicability: { has: "SHOPPING_ITEM" } },
    orderBy: { sortOrder: "asc" },
  });
}

export async function getShoppingItem(userId: string, shoppingItemId: string) {
  return prisma.shoppingItem.findFirst({
    where: { id: shoppingItemId, OR: [{ userId: null }, { userId }] },
    include: shoppingItemInclude,
  });
}

export async function createShoppingItem(userId: string | null, input: ShoppingItemPayload) {
  return prisma.$transaction(async (tx) => {
    await validateReferences(tx, input);
    return tx.shoppingItem.create({
      data: { userId, ...input },
      include: shoppingItemInclude,
    });
  });
}

export async function updateShoppingItem(
  userId: string,
  shoppingItemId: string,
  input: ShoppingItemPayload,
  isAdmin = false,
) {
  return prisma.$transaction(async (tx) => {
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
