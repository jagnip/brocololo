import { z } from "zod";
import { LogMealType } from "@/src/generated/enums";

export const logIngredientEditorRowSchema = z.object({
  ingredientId: z.string().min(1, { message: "Ingredient is required" }),
  unitId: z.string().min(1, { message: "Unit is required" }),
  amount: z.coerce
    .number()
    .positive({ message: "Amount must be greater than 0" }),
});

export const updateLogRecipeIngredientsSchema = z.object({
  logId: z.string().min(1),
  familyMemberId: z.string().min(1),
  entryId: z.string().min(1),
  entryRecipeId: z.string().min(1),
  ingredients: z.array(logIngredientEditorRowSchema).max(200),
});

export type UpdateLogRecipeIngredientsInput = z.infer<
  typeof updateLogRecipeIngredientsSchema
>;

export const upsertLogSlotSchema = z
  .object({
    logId: z.string().min(1),
    familyMemberId: z.string().min(1),
    entryId: z.string().min(1),
    recipeId: z.string().min(1).nullable(),
    planIdeaCustomName: z.string().min(1).nullable().optional(),
    planSlotId: z.string().min(1).nullable().optional(),
    ingredients: z.array(logIngredientEditorRowSchema).max(200),
  })
  .refine((data) => !(data.recipeId && data.planIdeaCustomName), {
    message: "Cannot select both a repository recipe and a plan idea meal",
  });

export type UpsertLogSlotInput = z.infer<typeof upsertLogSlotSchema>;

export const upsertLogSlotForDateSchema = z
  .object({
    familyMemberId: z.string().min(1),
    dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    mealType: z.enum([LogMealType.BREAKFAST, LogMealType.LUNCH, LogMealType.SNACK, LogMealType.DINNER]),
    recipeId: z.string().min(1).nullable(),
    planIdeaCustomName: z.string().min(1).nullable().optional(),
    planSlotId: z.string().min(1).nullable().optional(),
    ingredients: z.array(logIngredientEditorRowSchema).max(200),
  })
  .refine((data) => !(data.recipeId && data.planIdeaCustomName), {
    message: "Cannot select both a repository recipe and a plan idea meal",
  });

export type UpsertLogSlotForDateInput = z.infer<typeof upsertLogSlotForDateSchema>;

export const addRecipeToLogSchema = z.object({
  recipeId: z.string().min(1),
  familyMemberId: z.string().min(1),
  date: z.coerce.date(),
  mealType: z.enum([
    LogMealType.BREAKFAST,
    LogMealType.LUNCH,
    LogMealType.SNACK,
    LogMealType.DINNER,
  ]),
  ingredients: z.array(logIngredientEditorRowSchema).max(200),
});

export type AddRecipeToLogInput = z.input<typeof addRecipeToLogSchema>;
export type ParsedAddRecipeToLogInput = z.infer<typeof addRecipeToLogSchema>;

export const plannerPoolIngredientSchema = z.object({
  ingredientId: z.string().min(1),
  unitId: z.string().min(1),
  amount: z.coerce.number().positive(),
});

export const placePlannerPoolItemSchema = z.object({
  logId: z.string().min(1),
  familyMemberId: z.string().min(1),
  entryId: z.string().min(1),
  sourceRecipeId: z.string().min(1).nullable(),
  planSlotId: z.string().min(1),
  ingredients: z.array(plannerPoolIngredientSchema).max(200),
});

export type PlacePlannerPoolItemInput = z.infer<typeof placePlannerPoolItemSchema>;

export const duplicateLogEntrySchema = z.object({
  logId: z.string().min(1),
  familyMemberId: z.string().min(1),
  sourceEntryId: z.string().min(1),
  sourceRecipeId: z.string().min(1).nullable(),
  targetDay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  targetMealType: z.enum([
    LogMealType.BREAKFAST,
    LogMealType.LUNCH,
    LogMealType.SNACK,
    LogMealType.DINNER,
  ]),
  ingredients: z.array(plannerPoolIngredientSchema).max(200),
});

export type DuplicateLogEntryInput = z.infer<typeof duplicateLogEntrySchema>;

export const moveLogSlotSchema = z.object({
  sourceEntryId: z.string().min(1),
  targetEntryId: z.string().min(1).optional(),
  familyMemberId: z.string().min(1),
  date: z.iso.date(),
  targetMealType: z.enum([
    LogMealType.BREAKFAST,
    LogMealType.LUNCH,
    LogMealType.SNACK,
    LogMealType.DINNER,
  ]),
});

export type MoveLogSlotInput = z.infer<typeof moveLogSlotSchema>;

export const clearLogEntryAssignmentSchema = z.object({
  logId: z.string().min(1),
  familyMemberId: z.string().min(1),
  entryId: z.string().min(1),
});

export type ClearLogEntryAssignmentInput = z.infer<typeof clearLogEntryAssignmentSchema>;

/** Date-based Log: clears a person's meal slot without a plan-owned log id. */
export const clearLogSlotForDateSchema = z.object({
  familyMemberId: z.string().min(1),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mealType: z.enum([
    LogMealType.BREAKFAST,
    LogMealType.LUNCH,
    LogMealType.SNACK,
    LogMealType.DINNER,
  ]),
});

export type ClearLogSlotForDateInput = z.infer<typeof clearLogSlotForDateSchema>;

export const appendNextLogDaySchema = z.object({
  logId: z.string().min(1),
});

export type AppendNextLogDayInput = z.infer<typeof appendNextLogDaySchema>;

export const removeLogDaySchema = z.object({
  logId: z.string().min(1),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  // Explicit destructive confirmation token from UI.
  force: z.boolean().optional(),
});

export type RemoveLogDayInput = z.infer<typeof removeLogDaySchema>;
