import { Prisma } from "@/src/generated/client";
import { prisma } from "@/lib/db/index";
import { ingredientVisibilityWhere } from "@/lib/db/ingredient-visibility";
import { resolveShoppingItemCustomizations } from "@/lib/db/shopping-items";

const ingredientListInclude = {
  items: {
    where: { OR: [{ ingredient: { isNot: null } }, { shoppingItem: { isNot: null } }] },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    include: {
      ingredient: {
        include: {
          category: {
            select: { id: true, name: true, slug: true, sortOrder: true },
          },
        },
      },
      shoppingItem: {
        include: {
          category: {
            select: { id: true, name: true, slug: true, sortOrder: true },
          },
          defaultUnit: {
            select: { id: true, name: true, namePlural: true },
          },
        },
      },
    },
  },
} as const satisfies Prisma.IngredientListInclude;

export type IngredientListWithItems = Prisma.IngredientListGetPayload<{
  include: typeof ingredientListInclude;
}>;

export async function getIngredientLists(
  userId: string,
): Promise<IngredientListWithItems[]> {
  const lists = await prisma.ingredientList.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: ingredientListInclude,
  });
  const items = lists.flatMap((list) => list.items.flatMap((item) => item.shoppingItem ? [item.shoppingItem] : []));
  const resolved = await resolveShoppingItemCustomizations(userId, items);
  const byId = new Map(resolved.map((item) => [item.id, item]));
  return lists.map((list) => ({ ...list, items: list.items.map((item) => ({ ...item, shoppingItem: item.shoppingItem ? byId.get(item.shoppingItem.id) ?? item.shoppingItem : null })) }));
}

export async function createIngredientList(input: {
  userId: string;
  name: string;
}) {
  try {
    return await prisma.ingredientList.create({
      data: { userId: input.userId, name: input.name },
      include: ingredientListInclude,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new Error("INGREDIENT_LIST_NAME_TAKEN");
    throw error;
  }
}

export async function copyGroceryListToIngredientList(input: {
  userId: string;
  planId: string;
  name: string;
}) {
  try {
    return await prisma.$transaction(async (tx) => {
      const source = await tx.shoppingList.findFirst({
        where: { planId: input.planId, plan: { userId: input.userId } },
        select: {
          items: {
            orderBy: [{ position: "asc" }, { id: "asc" }],
            select: {
              groceryIngredient: { select: { ingredient: { select: { id: true, userId: true, logOnly: true } } } },
              shoppingItem: { select: { id: true, userId: true } },
            },
          },
        },
      });
      if (!source) throw new Error("SHOPPING_LIST_NOT_FOUND");

      const seen = new Set<string>();
      const items: Array<{ ingredientId?: string; shoppingItemId?: string; position: number }> = [];
      for (const row of source.items) {
        const ingredient = row.groceryIngredient?.ingredient;
        const shoppingItem = row.shoppingItem;
        const item = ingredient && !ingredient.logOnly && (ingredient.userId === null || ingredient.userId === input.userId)
          ? { ingredientId: ingredient.id }
          : shoppingItem && (shoppingItem.userId === null || shoppingItem.userId === input.userId)
            ? { shoppingItemId: shoppingItem.id }
            : null;
        if (!item) continue;
        const key = item.ingredientId ? `ingredient:${item.ingredientId}` : `shopping:${item.shoppingItemId}`;
        if (seen.has(key)) continue;
        seen.add(key);
        items.push({ ...item, position: items.length });
      }

      return tx.ingredientList.create({
        data: { userId: input.userId, name: input.name, items: { create: items } },
        select: { id: true },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new Error("INGREDIENT_LIST_NAME_TAKEN");
    throw error;
  }
}

export async function renameIngredientList(input: {
  userId: string;
  id: string;
  name: string;
}) {
  const owned = await prisma.ingredientList.findFirst({
    where: { id: input.id, userId: input.userId },
    select: { id: true },
  });
  if (!owned) {
    throw new Error("INGREDIENT_LIST_NOT_FOUND");
  }

  try {
    const list = await prisma.ingredientList.update({
      where: { id: input.id },
      data: { name: input.name },
      include: ingredientListInclude,
    });
    const items = list.items.flatMap((item) => item.shoppingItem ? [item.shoppingItem] : []);
    const resolved = await resolveShoppingItemCustomizations(input.userId, items);
    const byId = new Map(resolved.map((item) => [item.id, item]));
    return { ...list, items: list.items.map((item) => ({ ...item, shoppingItem: item.shoppingItem ? byId.get(item.shoppingItem.id) ?? null : null })) };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new Error("INGREDIENT_LIST_NAME_TAKEN");
    throw error;
  }
}

export async function deleteIngredientList(input: { userId: string; id: string }) {
  const owned = await prisma.ingredientList.findFirst({
    where: { id: input.id, userId: input.userId },
    select: { id: true },
  });
  if (!owned) {
    throw new Error("INGREDIENT_LIST_NOT_FOUND");
  }

  return prisma.ingredientList.delete({
    where: { id: input.id },
    select: { id: true },
  });
}

export async function addIngredientToList(input: {
  userId: string;
  listId: string;
  ingredientId: string;
}) {
  const owned = await prisma.ingredientList.findFirst({
    where: { id: input.listId, userId: input.userId },
    select: { id: true },
  });
  if (!owned) {
    throw new Error("INGREDIENT_LIST_NOT_FOUND");
  }

  const ingredient = await prisma.ingredient.findFirst({
    where: { id: input.ingredientId, ...ingredientVisibilityWhere(input.userId) },
    select: { id: true },
  });
  if (!ingredient) {
    throw new Error("INGREDIENT_NOT_FOUND");
  }

  try {
    return await prisma.ingredientListItem.create({
      data: {
        listId: input.listId,
        ingredientId: input.ingredientId,
      },
      include: {
        ingredient: {
          include: {
            category: {
              select: { id: true, name: true, slug: true, sortOrder: true },
            },
          },
        },
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return prisma.ingredientListItem.findFirstOrThrow({
        where: { listId: input.listId, ingredientId: input.ingredientId },
        include: {
          ingredient: {
            include: {
              category: {
                select: { id: true, name: true, slug: true, sortOrder: true },
              },
            },
          },
        },
      });
    }
    throw error;
  }
}

export async function addShoppingItemToList(input: {
  userId: string;
  listId: string;
  shoppingItemId: string;
}) {
  const owned = await prisma.ingredientList.findFirst({
    where: { id: input.listId, userId: input.userId },
    select: { id: true },
  });
  if (!owned) throw new Error("INGREDIENT_LIST_NOT_FOUND");

  const shoppingItem = await prisma.shoppingItem.findFirst({
    where: { id: input.shoppingItemId, OR: [{ userId: null }, { userId: input.userId }] },
    select: { id: true },
  });
  if (!shoppingItem) throw new Error("SHOPPING_ITEM_NOT_FOUND");

  try {
    const item = await prisma.ingredientListItem.create({
      data: { listId: input.listId, shoppingItemId: input.shoppingItemId },
      include: ingredientListInclude.items.include,
    });
    return { ...item, shoppingItem: item.shoppingItem ? (await resolveShoppingItemCustomizations(input.userId, [item.shoppingItem]))[0] : null };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const item = await prisma.ingredientListItem.findFirstOrThrow({
        where: { listId: input.listId, shoppingItemId: input.shoppingItemId },
        include: ingredientListInclude.items.include,
      });
      return { ...item, shoppingItem: item.shoppingItem ? (await resolveShoppingItemCustomizations(input.userId, [item.shoppingItem]))[0] : null };
    }
    throw error;
  }
}

export async function removeIngredientFromList(input: {
  userId: string;
  listId: string;
  ingredientId: string;
}) {
  const owned = await prisma.ingredientList.findFirst({
    where: { id: input.listId, userId: input.userId },
    select: { id: true },
  });
  if (!owned) {
    throw new Error("INGREDIENT_LIST_NOT_FOUND");
  }

  await prisma.ingredientListItem.deleteMany({
    where: { listId: input.listId, ingredientId: input.ingredientId },
  });
}

export async function removeShoppingItemFromList(input: {
  userId: string;
  listId: string;
  shoppingItemId: string;
}) {
  const owned = await prisma.ingredientList.findFirst({
    where: { id: input.listId, userId: input.userId },
    select: { id: true },
  });
  if (!owned) throw new Error("INGREDIENT_LIST_NOT_FOUND");

  await prisma.ingredientListItem.deleteMany({
    where: { listId: input.listId, shoppingItemId: input.shoppingItemId },
  });
}
