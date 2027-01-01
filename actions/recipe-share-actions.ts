"use server";

import { getAppOrigin } from "@/lib/app-origin";
import { requireUser } from "@/lib/auth/session";
import { ROUTES } from "@/lib/constants";
import {
  createRecipeShare,
  getActiveRecipeShare,
  revokeRecipeShare,
} from "@/lib/db/recipe-share";

async function shareUrl(token: string) {
  return `${await getAppOrigin()}${ROUTES.shareRecipe(token)}`;
}

/** Owner-only: the recipe's live share link, if any. */
export async function getActiveRecipeShareAction(recipeId: string): Promise<
  | { type: "success"; url: string }
  | { type: "none" }
  | { type: "error"; message: string }
> {
  try {
    const { id: userId } = await requireUser();
    const share = await getActiveRecipeShare(userId, recipeId);
    if (!share) {
      return { type: "none" };
    }
    return { type: "success", url: await shareUrl(share.token) };
  } catch {
    return { type: "error", message: "Couldn't load the share link. Reload and try again." };
  }
}

/** Owner-only: returns the live link, or makes one. */
export async function createRecipeShareAction(recipeId: string): Promise<
  | { type: "success"; url: string }
  | { type: "error"; message: string }
> {
  try {
    const { id: userId } = await requireUser();
    const result = await createRecipeShare(userId, recipeId);
    if (!result.ok) {
      return {
        type: "error",
        message:
          result.error === "recipe_archived"
            ? "Restore this recipe to share it."
            : "Couldn't create link. Reload and try again.",
      };
    }
    return { type: "success", url: await shareUrl(result.token) };
  } catch {
    return { type: "error", message: "Couldn't create link. Try again." };
  }
}

/** Owner-only: stops the live link so it no longer opens. */
export async function revokeRecipeShareAction(recipeId: string): Promise<
  | { type: "success" }
  | { type: "error"; message: string }
> {
  try {
    const { id: userId } = await requireUser();
    const stopped = await revokeRecipeShare(userId, recipeId);
    if (!stopped) {
      return { type: "error", message: "Couldn't stop sharing. Reload and try again." };
    }
    return { type: "success" };
  } catch {
    return { type: "error", message: "Couldn't stop sharing. Try again." };
  }
}
