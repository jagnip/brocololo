"use server";

import { redirect } from "next/navigation";
import { Prisma } from "@/src/generated/client";
import { ROUTES } from "@/lib/constants";
import {
  createIngredient,
  createLogOnlyIngredient,
  deleteIngredient,
  findAvailableSlug,
  findIngredientIdentityDuplicate,
  getGramsUnit,
  getIngredientById,
  getIngredientForEdit,
  getIngredientCategorySlugById,
  getIngredientDeleteUsages,
  isIngredientReferencedByActiveLogPreset,
  updateIngredient,
  updateLogOnlyIngredient,
  upsertIngredientUserCustomization,
} from "@/lib/db/ingredients";
import {
  ingredientShoppingOverlaySchema,
  makeIngredientSchema,
  logOnlyIngredientSchema,
  type IngredientFormValues,
  type LogOnlyIngredientFormValues,
} from "@/lib/validations/ingredient";
import type { IngredientType } from "@/types/ingredient";
import { appendRedirectToastToPath } from "@/lib/messages";
import { getIngredientDisplayName } from "@/lib/ingredients/format";
import { requireUser } from "@/lib/auth/session";

type IngredientActionError = {
  type: "error";
  message: string;
};

type IngredientActionSuccess = {
  type: "success";
  ingredient: IngredientType;
  conversionFallback?: {
    updatedRows: number;
    updatedRecipes: number;
  };
};

type IngredientInlineActionResult = IngredientActionError | IngredientActionSuccess;

function resolveDefaultUnitId(input: {
  preferredDefaultUnitId: string | null;
  unitConversions: Array<{ unitId: string }>;
  gramsUnitId: string;
}) {
  const availableUnitIds = new Set(input.unitConversions.map((conversion) => conversion.unitId));

  if (
    input.preferredDefaultUnitId != null &&
    availableUnitIds.has(input.preferredDefaultUnitId)
  ) {
    return input.preferredDefaultUnitId;
  }

  if (availableUnitIds.has(input.gramsUnitId)) {
    return input.gramsUnitId;
  }

  return input.unitConversions[0]?.unitId ?? null;
}

function getIngredientAlreadyExistsMessage(input: {
  name: string;
  descriptor: string | null;
  brand: string | null;
}) {
  return `${getIngredientDisplayName(input.name, input.brand, input.descriptor)} already exists`;
}

async function saveIngredient(
  formData: IngredientFormValues,
  params: { ingredientId?: string; promote?: boolean },
): Promise<IngredientInlineActionResult> {
  const { id: userId, isAdmin } = await requireUser();
  const gramsUnit = await getGramsUnit();
  if (!gramsUnit) {
    return {
      type: "error",
      message: "Couldn't save this ingredient. Contact support.",
    };
  }

  if (params.ingredientId) {
    const existing = await getIngredientById(params.ingredientId);
    if (!existing) {
      return { type: "error", message: "Ingredient no longer exists" };
    }

    if (existing.logOnly && (!params.promote || existing.userId !== userId)) {
      return { type: "error", message: "Ingredient no longer exists" };
    }
    if (params.promote && (!existing.logOnly || existing.userId !== userId)) {
      return { type: "error", message: "Ingredient no longer exists" };
    }

    // Global ingredients persist grocery fields in per-user overlays only.
    if (existing.userId === null) {
      const parsedOverlay = ingredientShoppingOverlaySchema.safeParse({
        supermarketUrl: formData.supermarketUrl,
        groceryAdditionalInfo: formData.groceryAdditionalInfo,
        grocerySubstitutionNote: formData.grocerySubstitutionNote,
      });

      if (!parsedOverlay.success) {
        return {
          type: "error",
          message:
            parsedOverlay.error.issues[0]?.message ??
            "Check shopping fields and try again.",
        };
      }

      // Non-admins only edit their shopping overlay on global ingredients.
      if (!isAdmin) {
        const ingredient = await upsertIngredientUserCustomization(
          userId,
          params.ingredientId,
          parsedOverlay.data,
        );

        if (!ingredient) {
          return {
            type: "error",
            message: "Couldn't save your shopping preferences. Try again.",
          };
        }

        return {
          type: "success",
          ingredient: ingredient as unknown as IngredientType,
        };
      }

      // Admins may also update canonical fields below; overlay is saved after full update.
    }

    if (existing.userId !== null && existing.userId !== userId && !isAdmin) {
      return {
        type: "error",
        message: "You don't have permission to edit this ingredient",
      };
    }
  }

  const parsed = makeIngredientSchema(gramsUnit.id).safeParse(formData);
  if (!parsed.success) {
    return {
      type: "error",
      message:
        parsed.error.issues[0]?.message ??
        "Check ingredient details and try again.",
    };
  }

  const { visibility, ...parsedWithoutVisibility } = parsed.data;
  const isGlobalCreate = !params.ingredientId && isAdmin && visibility === "global";
  const isGlobalEdit =
    params.ingredientId != null &&
    (await getIngredientById(params.ingredientId))?.userId === null;

  const normalizedPayload = {
    ...parsedWithoutVisibility,
    // Grocery fields on global ingredients live in per-user overlays, not canonical rows.
    ...(isGlobalCreate || isGlobalEdit
      ? {
          supermarketUrl: null,
          groceryAdditionalInfo: null,
          grocerySubstitutionNote: null,
        }
      : {}),
    defaultUnitId: resolveDefaultUnitId({
      preferredDefaultUnitId: parsed.data.defaultUnitId ?? null,
      unitConversions: parsed.data.unitConversions,
      gramsUnitId: gramsUnit.id,
    }),
  };

  const ownerUserId = params.ingredientId
    ? (await getIngredientById(params.ingredientId))?.userId ?? userId
    : isGlobalCreate
      ? null
      : userId;

  const duplicate = await findIngredientIdentityDuplicate({
    name: parsed.data.name,
    descriptor: parsed.data.descriptor,
    brand: parsed.data.brand,
    categoryId: parsed.data.categoryId,
    ownerUserId,
    excludeIngredientId: params.ingredientId,
  });

  if (duplicate) {
    return {
      type: "error",
      message: getIngredientAlreadyExistsMessage(parsed.data),
    };
  }

  const categorySlug = await getIngredientCategorySlugById(parsed.data.categoryId);

  const slug = await findAvailableSlug(
    {
      name: parsed.data.name,
      descriptor: parsed.data.descriptor,
      brand: parsed.data.brand,
      categorySlug,
    },
    {
      ownerUserId,
      excludeIngredientId: params.ingredientId,
    },
  );

  let ingredient: IngredientType;
  let conversionFallback: IngredientActionSuccess["conversionFallback"];

  try {
    if (params.ingredientId) {
      const updated = await updateIngredient(
        params.ingredientId,
        {
          ...normalizedPayload,
          slug,
          // Satisfies IngredientPayload; ignored on update (visibility is create-only).
          visibility,
        },
        { gramsUnitId: gramsUnit.id, ...(params.promote ? { promoteForUserId: userId } : {}) },
      );
      ingredient = updated.ingredient as IngredientType;
      if (updated.fallbackStats.updatedRows > 0) {
        conversionFallback = updated.fallbackStats;
      }
    } else {
      ingredient = (await createIngredient(ownerUserId, {
        ...normalizedPayload,
        slug,
        visibility,
      })) as IngredientType;
    }
  } catch (error) {
    console.error("Error saving ingredient", error);

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return {
          type: "error",
          message: getIngredientAlreadyExistsMessage(parsed.data),
        };
      }
    }

    return {
      type: "error",
      message: params.ingredientId
        ? "Couldn't update ingredient. Try again."
        : "Couldn't create ingredient. Try again.",
    };
  }

  // Persist grocery overlay for global ingredients (create + admin edit).
  if (isGlobalCreate || isGlobalEdit) {
    const parsedOverlay = ingredientShoppingOverlaySchema.safeParse({
      supermarketUrl: formData.supermarketUrl,
      groceryAdditionalInfo: formData.groceryAdditionalInfo,
      grocerySubstitutionNote: formData.grocerySubstitutionNote,
    });

    if (!parsedOverlay.success) {
      return {
        type: "error",
        message:
          parsedOverlay.error.issues[0]?.message ??
          "Check shopping fields and try again.",
      };
    }

    const overlayIngredient = await upsertIngredientUserCustomization(
      userId,
      ingredient.id,
      parsedOverlay.data,
    );

    if (overlayIngredient) {
      ingredient = overlayIngredient as unknown as IngredientType;
    }
  }

  return {
    type: "success",
    ingredient,
    conversionFallback,
  };
}

export const createIngredientAction = async (formData: IngredientFormValues) => {
  const result = await saveIngredient(formData, {});
  if (result.type === "error") {
    return result;
  }

  redirect(appendRedirectToastToPath(ROUTES.ingredients, "ingredientCreated"));
};

export const getIngredientForEditAction = async (ingredientId: string) => {
  const { id: userId } = await requireUser();
  const ingredient = await getIngredientForEdit(userId, ingredientId);
  return ingredient ? { type: "success" as const, ingredient } : { type: "error" as const, message: "Ingredient no longer exists" };
};

export const updateIngredientAction = async (
  ingredientId: string,
  formData: IngredientFormValues,
) => {
  const result = await saveIngredient(formData, { ingredientId });
  if (result.type === "error") {
    return result;
  }

  redirect(appendRedirectToastToPath(ROUTES.ingredients, "ingredientUpdated"));
};

export const createIngredientInlineAction = async (
  formData: IngredientFormValues,
): Promise<IngredientInlineActionResult> => {
  return saveIngredient(formData, {});
};

export const updateIngredientInlineAction = async (
  ingredientId: string,
  formData: IngredientFormValues,
): Promise<IngredientInlineActionResult> => {
  return saveIngredient(formData, { ingredientId });
};

export const createLogOnlyIngredientAction = async (formData: LogOnlyIngredientFormValues) => {
  const { id: userId } = await requireUser();
  const parsed = logOnlyIngredientSchema.safeParse(formData);
  if (!parsed.success) return { type: "error" as const, message: parsed.error.issues[0]?.message ?? "Check ingredient details and try again." };
  try {
    const ingredient = await createLogOnlyIngredient(userId, parsed.data);
    return { type: "success" as const, ingredient };
  } catch (error) {
    console.error("Error creating log-only ingredient", error);
    return { type: "error" as const, message: "Couldn't create ingredient. Try again." };
  }
};

export const updateLogOnlyIngredientAction = async (ingredientId: string, formData: LogOnlyIngredientFormValues) => {
  const { id: userId } = await requireUser();
  const parsed = logOnlyIngredientSchema.safeParse(formData);
  if (!parsed.success) return { type: "error" as const, message: parsed.error.issues[0]?.message ?? "Check ingredient details and try again." };
  try {
    if (!await updateLogOnlyIngredient(userId, ingredientId, parsed.data)) return { type: "error" as const, message: "Ingredient no longer exists" };
    return { type: "success" as const, ingredientId };
  } catch (error) {
    console.error("Error updating log-only ingredient", error);
    return { type: "error" as const, message: "Couldn't update ingredient. Try again." };
  }
};

export const promoteLogOnlyIngredientAction = async (ingredientId: string, formData: IngredientFormValues) => {
  return saveIngredient(formData, { ingredientId, promote: true });
};

export const deleteIngredientAction = async (ingredientId: string) => {
  const { id: userId, isAdmin } = await requireUser();
  const existing = await getIngredientById(ingredientId);

  if (!existing) {
    return { type: "error", message: "Ingredient no longer exists" };
  }

  if (existing.userId === null && !isAdmin) {
    return {
      type: "error",
      message: "You don't have permission to delete global ingredients",
    };
  }

  if (existing.userId !== null && existing.userId !== userId && !isAdmin) {
    return {
      type: "error",
      message: "You don't have permission to delete this ingredient",
    };
  }

  const usage = await getIngredientDeleteUsages(ingredientId);

  if (usage.length > 0) {
    const recipeList = usage
      .slice(0, 5)
      .map((item) => item.recipeName)
      .join(", ");
    const suffix = usage.length > 5 ? ` and ${usage.length - 5} more` : "";

    return {
      type: "error",
      message: `Can't delete this ingredient because it's used in: ${recipeList}${suffix}.`,
    };
  }

  if (await isIngredientReferencedByActiveLogPreset(ingredientId)) {
    return {
      type: "error",
      message: "Can't delete this ingredient because it's used in an active log preset.",
    };
  }

  try {
    await deleteIngredient(ingredientId);
  } catch (error) {
    console.error("Error deleting ingredient", error);

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        return {
          type: "error",
          message: "Can't delete this ingredient because it's used elsewhere",
        };
      }

      if (error.code === "P2025") {
        return {
          type: "error",
          message: "Ingredient no longer exists",
        };
      }
    }

    return {
      type: "error",
      message: "Couldn't delete ingredient. Try again.",
    };
  }

  redirect(ROUTES.ingredients);
};
