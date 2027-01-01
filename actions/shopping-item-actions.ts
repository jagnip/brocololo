"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import {
  createShoppingItem,
  deleteShoppingItem,
  updateShoppingItem,
} from "@/lib/db/shopping-items";
import {
  createShoppingItemSchema,
  deleteShoppingItemSchema,
  updateShoppingItemSchema,
} from "@/lib/validations/shopping-item";
import { ROUTES } from "@/lib/constants";
import { appendRedirectToastToPath } from "@/lib/messages";

type ShoppingItemActionResult =
  | { type: "success" }
  | { type: "error"; message: string };

const createActionSchema = createShoppingItemSchema.extend({
  visibility: z.enum(["private", "public", "global"]).default("private"),
});

function actionError(error: unknown): ShoppingItemActionResult {
  if (error instanceof Error && error.message === "SHOPPING_ITEM_NOT_FOUND") {
    return { type: "error", message: "Shopping item no longer exists" };
  }
  if (error instanceof Error && error.message === "SHOPPING_ITEM_CATEGORY_NOT_FOUND") {
    return { type: "error", message: "Choose a shopping-item category" };
  }
  if (error instanceof Error && error.message === "SHOPPING_ITEM_UNIT_NOT_FOUND") {
    return { type: "error", message: "Choose an existing unit" };
  }
  if (error instanceof Error && error.message === "SHOPPING_ITEM_FORBIDDEN") {
    return { type: "error", message: "You cannot change public shopping item details" };
  }
  return { type: "error", message: "Couldn't save shopping item. Try again." };
}

export async function createShoppingItemAction(input: unknown): Promise<ShoppingItemActionResult> {
  const parsed = createActionSchema.safeParse(input);
  if (!parsed.success) {
    return { type: "error", message: parsed.error.issues[0]?.message ?? "Couldn't save. Reload and try again." };
  }

  try {
    const { id: userId, isAdmin } = await requireUser();
    const { visibility, ...data } = parsed.data;
    await createShoppingItem(isAdmin && visibility !== "private" ? null : userId, data, userId);
  } catch (error) {
    return actionError(error);
  }

  // Server redirect updates the router in the action response, like Ingredients.
  redirect(appendRedirectToastToPath(ROUTES.catalogShoppingItems, "shoppingItemCreated"));
}

export async function updateShoppingItemAction(input: unknown): Promise<ShoppingItemActionResult> {
  const parsed = updateShoppingItemSchema.safeParse(input);
  if (!parsed.success) {
    return { type: "error", message: parsed.error.issues[0]?.message ?? "Couldn't save. Reload and try again." };
  }

  try {
    const { id: userId, isAdmin } = await requireUser();
    const { shoppingItemId, ...data } = parsed.data;
    await updateShoppingItem(userId, shoppingItemId, data, isAdmin);
  } catch (error) {
    return actionError(error);
  }

  redirect(appendRedirectToastToPath(ROUTES.catalogShoppingItems, "shoppingItemUpdated"));
}

export async function deleteShoppingItemAction(input: unknown): Promise<ShoppingItemActionResult> {
  const parsed = deleteShoppingItemSchema.safeParse(input);
  if (!parsed.success) return { type: "error", message: "Couldn't save. Reload and try again." };

  try {
    const { id: userId, isAdmin } = await requireUser();
    await deleteShoppingItem(userId, parsed.data.shoppingItemId, isAdmin);
    return { type: "success" };
  } catch (error) {
    return actionError(error);
  }
}
