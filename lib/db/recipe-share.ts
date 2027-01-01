import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db/index";

export type ResolvedRecipeShare = {
  shareId: string;
  recipeId: string;
  /** Owner of the recipe: the share page loads the recipe as this user. */
  userId: string;
};

export type ActiveRecipeShare = {
  id: string;
  token: string;
};

export type CreateRecipeShareResult =
  | { ok: true; token: string; shareId: string }
  | { ok: false; error: "recipe_not_found" | "recipe_archived" };

/** Validates a public share token. Revoked and unknown tokens resolve to null. */
export async function resolveRecipeShare(
  token: string,
): Promise<ResolvedRecipeShare | null> {
  const row = await prisma.recipeShare.findUnique({
    where: { token },
    include: { recipe: { select: { id: true, userId: true } } },
  });

  if (!row || row.revokedAt != null) {
    return null;
  }

  return { shareId: row.id, recipeId: row.recipe.id, userId: row.recipe.userId };
}

/** Owner-only: the recipe's live share link, if any. */
export async function getActiveRecipeShare(
  userId: string,
  recipeId: string,
): Promise<ActiveRecipeShare | null> {
  return prisma.recipeShare.findFirst({
    where: { recipeId, revokedAt: null, recipe: { userId } },
    orderBy: { createdAt: "desc" },
    select: { id: true, token: true },
  });
}

/**
 * Owner-only: returns the recipe's live link, or makes one. A recipe has at most one live link,
 * so calling this twice gives the same token until sharing is stopped.
 * An archived recipe keeps its existing link but can't start sharing.
 */
export async function createRecipeShare(
  userId: string,
  recipeId: string,
): Promise<CreateRecipeShareResult> {
  const recipe = await prisma.recipe.findFirst({
    where: { id: recipeId, userId },
    select: { id: true, archivedAt: true },
  });
  if (!recipe) {
    return { ok: false, error: "recipe_not_found" };
  }

  const existing = await getActiveRecipeShare(userId, recipeId);
  if (existing) {
    return { ok: true, token: existing.token, shareId: existing.id };
  }
  if (recipe.archivedAt != null) {
    return { ok: false, error: "recipe_archived" };
  }

  const share = await prisma.recipeShare.create({
    data: {
      recipeId,
      token: randomBytes(32).toString("base64url"),
      createdByUserId: userId,
    },
    select: { id: true, token: true },
  });

  return { ok: true, token: share.token, shareId: share.id };
}

/** Owner-only: stops the live link. Returns false when there was nothing to stop. */
export async function revokeRecipeShare(
  userId: string,
  recipeId: string,
): Promise<boolean> {
  const result = await prisma.recipeShare.updateMany({
    where: { recipeId, revokedAt: null, recipe: { userId } },
    data: { revokedAt: new Date() },
  });

  return result.count > 0;
}
