import type { Prisma } from "@/src/generated/client";

/** Seed catalog (userId null) plus the signed-in user's custom ingredients. */
export function ingredientVisibilityWhere(userId: string): Prisma.IngredientWhereInput {
  return { logOnly: false, OR: [{ userId: null }, { userId }] };
}

export async function assertCatalogIngredients(
  tx: Prisma.TransactionClient,
  userId: string,
  ingredientIds: string[],
) {
  const ids = [...new Set(ingredientIds)];
  if (ids.length === 0) return;
  const ingredients = await tx.ingredient.findMany({
    where: { id: { in: ids }, ...ingredientVisibilityWhere(userId) },
    select: { id: true },
  });
  if (ingredients.length !== ids.length) throw new Error("INGREDIENT_NOT_FOUND");
}
