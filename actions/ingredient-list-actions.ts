"use server";

import { revalidatePath } from "next/cache";
import { ROUTES } from "@/lib/constants";
import { requireUser } from "@/lib/auth/session";
import {
  addIngredientToList,
  addShoppingItemToList,
  createIngredientList,
  copyGroceryListToIngredientList,
  deleteIngredientList,
  removeIngredientFromList,
  removeShoppingItemFromList,
  renameIngredientList,
} from "@/lib/db/ingredient-lists";
import {
  addIngredientToListSchema,
  addShoppingItemToListSchema,
  createIngredientListSchema,
  copyGroceryListSchema,
  deleteIngredientListSchema,
  removeIngredientFromListSchema,
  removeShoppingItemFromListSchema,
  renameIngredientListSchema,
} from "@/lib/validations/ingredient-list";

function revalidateIngredientLists() {
  revalidatePath(ROUTES.groceries, "layout");
}

export async function copyGroceryListAction(input: unknown): Promise<
  | { type: "success"; listId: string }
  | { type: "error"; message: string; code?: "duplicate_name" }
> {
  const parsed = copyGroceryListSchema.safeParse(input);
  if (!parsed.success) return { type: "error", message: parsed.error.issues[0]?.message ?? "Could not save list. Try again." };

  try {
    const { id: userId } = await requireUser();
    const list = await copyGroceryListToIngredientList({ userId, ...parsed.data });
    revalidateIngredientLists();
    revalidatePath(ROUTES.savedLists);
    return { type: "success", listId: list.id };
  } catch (error) {
    if (error instanceof Error && error.message === "INGREDIENT_LIST_NAME_TAKEN") {
      return { type: "error", code: "duplicate_name", message: `You already have a list called ${parsed.data.name}` };
    }
    return { type: "error", message: "Could not save list. Try again." };
  }
}

export async function addShoppingItemToListAction(input: unknown): Promise<
  { type: "success" } | { type: "error"; message: string }
> {
  const parsed = addShoppingItemToListSchema.safeParse(input);
  if (!parsed.success) return { type: "error", message: "Could not add item to list. Try again." };

  try {
    const { id: userId } = await requireUser();
    await addShoppingItemToList({ userId, ...parsed.data });
    revalidateIngredientLists();
    return { type: "success" };
  } catch {
    return { type: "error", message: "Could not add item to list. Try again." };
  }
}

export async function createIngredientListAction(input: unknown): Promise<
  | { type: "success"; listId: string }
  | { type: "error"; message: string; code?: "duplicate_name" }
> {
  const parsed = createIngredientListSchema.safeParse(input);
  if (!parsed.success) {
    return {
      type: "error",
      message:
        parsed.error.issues[0]?.message ?? "Could not create list. Try again.",
    };
  }

  try {
    const { id: userId } = await requireUser();
    const list = await createIngredientList({ userId, name: parsed.data.name });
    revalidateIngredientLists();
    return { type: "success", listId: list.id };
  } catch (error) {
    if (error instanceof Error && error.message === "INGREDIENT_LIST_NAME_TAKEN") {
      return { type: "error", code: "duplicate_name", message: `You already have a list called ${parsed.data.name}` };
    }
    return { type: "error", message: "Could not create list. Try again." };
  }
}

export async function renameIngredientListAction(input: unknown): Promise<
  { type: "success" } | { type: "error"; message: string; code?: "duplicate_name" }
> {
  const parsed = renameIngredientListSchema.safeParse(input);
  if (!parsed.success) {
    return {
      type: "error",
      message:
        parsed.error.issues[0]?.message ?? "Could not rename list. Try again.",
    };
  }

  try {
    const { id: userId } = await requireUser();
    await renameIngredientList({
      userId,
      id: parsed.data.listId,
      name: parsed.data.name,
    });
    revalidateIngredientLists();
    return { type: "success" };
  } catch (error) {
    if (error instanceof Error && error.message === "INGREDIENT_LIST_NAME_TAKEN") {
      return { type: "error", code: "duplicate_name", message: `You already have a list called ${parsed.data.name}` };
    }
    return { type: "error", message: "Could not rename list. Try again." };
  }
}

export async function deleteIngredientListAction(input: unknown): Promise<
  { type: "success" } | { type: "error"; message: string }
> {
  const parsed = deleteIngredientListSchema.safeParse(input);
  if (!parsed.success) {
    return {
      type: "error",
      message: "Could not delete list. Try again.",
    };
  }

  try {
    const { id: userId } = await requireUser();
    await deleteIngredientList({ userId, id: parsed.data.listId });
    revalidateIngredientLists();
    return { type: "success" };
  } catch {
    return { type: "error", message: "Could not delete list. Try again." };
  }
}

export async function addIngredientToListAction(input: unknown): Promise<
  { type: "success" } | { type: "error"; message: string }
> {
  const parsed = addIngredientToListSchema.safeParse(input);
  if (!parsed.success) {
    return {
      type: "error",
      message: "Could not add ingredient to list. Try again.",
    };
  }

  try {
    const { id: userId } = await requireUser();
    await addIngredientToList({
      userId,
      listId: parsed.data.listId,
      ingredientId: parsed.data.ingredientId,
    });
    revalidateIngredientLists();
    return { type: "success" };
  } catch {
    return {
      type: "error",
      message: "Could not add ingredient to list. Try again.",
    };
  }
}

export async function removeIngredientFromListAction(input: unknown): Promise<
  { type: "success" } | { type: "error"; message: string }
> {
  const parsed = removeIngredientFromListSchema.safeParse(input);
  if (!parsed.success) {
    return {
      type: "error",
      message: "Could not remove ingredient from list. Try again.",
    };
  }

  try {
    const { id: userId } = await requireUser();
    await removeIngredientFromList({
      userId,
      listId: parsed.data.listId,
      ingredientId: parsed.data.ingredientId,
    });
    revalidateIngredientLists();
    return { type: "success" };
  } catch {
    return {
      type: "error",
      message: "Could not remove ingredient from list. Try again.",
    };
  }
}

export async function removeShoppingItemFromListAction(input: unknown): Promise<
  { type: "success" } | { type: "error"; message: string }
> {
  const parsed = removeShoppingItemFromListSchema.safeParse(input);
  if (!parsed.success) return { type: "error", message: "Could not remove item from list. Try again." };

  try {
    const { id: userId } = await requireUser();
    await removeShoppingItemFromList({ userId, ...parsed.data });
    revalidateIngredientLists();
    return { type: "success" };
  } catch {
    return { type: "error", message: "Could not remove item from list. Try again." };
  }
}
