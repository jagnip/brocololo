import { z } from "zod";
import { deriveSubstitutionsAllowed } from "@/lib/groceries/substitutions";

const nullableTrimmedText = (max: number, message: string) =>
  z
    .string()
    .max(max, { message })
    .nullish()
    .transform((value) => {
      if (!value) return null;
      const trimmed = value.trim();
      return trimmed === "" ? null : trimmed;
    });

// All fields are individually optional. Rows with neither source id nor a
// non-empty displayLabel are filtered out and deleted by the action layer; the
// schema deliberately allows them through so that "cleared" rows aren't blocked
// at validation time. Amount and unit are independent — either can be set alone.
const shoppingListEditableItemBaseSchema = z.object({
  id: z.string().min(1),
  // True when the row was added in the edit form and hasn't been persisted yet;
  // the action layer uses this to route the row through create instead of update.
  isNew: z.boolean(),
  ingredientId: z.string().min(1).nullish().transform((value) => value ?? null),
  shoppingItemId: z.string().min(1).nullish().transform((value) => value ?? null),
  ingredientCategoryId: z.string().min(1),
  displayLabel: z.string().trim().max(120),
  unitId: z.string().min(1).nullish().transform((value) => value ?? null),
  amount: z.number().positive().nullish().transform((value) => value ?? null),
  additionalInfo: nullableTrimmedText(200, "Keep notes under 200 characters."),
  // Kept for API compat; overwritten from substitutionNote during parse.
  substitutionsAllowed: z.boolean(),
  substitutionNote: nullableTrimmedText(
    200,
    "Keep substitutions under 200 characters.",
  ),
});

export const shoppingListEditableItemSchema =
  shoppingListEditableItemBaseSchema.transform((row) => ({
    ...row,
    substitutionsAllowed: deriveSubstitutionsAllowed(row.substitutionNote),
  }));

export const saveShoppingListEditsSchema = z.object({
  planId: z.string().min(1),
  // Allow saving even when every row was cleared (results in a full delete).
  items: z.array(shoppingListEditableItemSchema),
  // Persisted row ids removed via trash (omitted from items); merged with
  // cleared-name deletes in the action layer.
  deletedItemIds: z.array(z.string().min(1)).default([]),
});

export const deleteActiveShoppingLayoutPresetSchema = z.object({
  planId: z.string().min(1),
  presetId: z.string().min(1),
});

export const updateShoppingLayoutPresetSchema = z.object({
  planId: z.string().min(1),
  presetId: z.string().min(1),
  orderedCategoryIds: z.array(z.string().min(1)).min(1),
});

export const renameShoppingLayoutPresetSchema = z.object({
  planId: z.string().min(1),
  presetId: z.string().min(1),
  name: z.string().trim().min(1).max(60),
});

export const deleteShoppingListSchema = z.object({
  planId: z.string().min(1),
});

export type SaveShoppingListEditsPayload = z.infer<
  typeof saveShoppingListEditsSchema
>;

export const groceryGenerationExclusionsSchema = z.object({
  excludedRecipeIds: z.array(z.string().min(1)),
  includedAvailableRecipeIds: z.array(z.string().min(1)).optional(),
  excludedCustomMealKeys: z.array(z.string().min(1)).optional(),
  excludedCustomMealNames: z.array(z.string().min(1)).optional(),
  includedAvailableCustomMealKeys: z.array(z.string().min(1)).optional(),
});

export type GroceryGenerationExclusionsPayload = z.infer<
  typeof groceryGenerationExclusionsSchema
>;
