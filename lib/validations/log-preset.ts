import { z } from "zod";

export const LOG_PRESET_NAME_MAX_LENGTH = 100;
export const LOG_PRESET_MAX_INGREDIENTS = 200;

export const logPresetIngredientSchema = z.object({
  ingredientId: z.string().min(1),
  unitId: z.string().min(1),
  amount: z.coerce.number().finite().positive({ message: "Enter a positive quantity." }),
});

const logPresetDefinitionFields = {
  name: z.string().trim().min(1, { message: "Enter a preset name." }).max(LOG_PRESET_NAME_MAX_LENGTH),
  ingredients: z.array(logPresetIngredientSchema).min(1, { message: "Add an ingredient." }).max(LOG_PRESET_MAX_INGREDIENTS),
};

export const createLogPresetSchema = z.object(logPresetDefinitionFields);
export const updateLogPresetSchema = z.object({
  presetId: z.string().min(1),
  expectedRevision: z.number().int().positive(),
  ...logPresetDefinitionFields,
});
export const deleteLogPresetSchema = z.object({
  presetId: z.string().min(1),
  expectedRevision: z.number().int().positive(),
});

const dateKeySchema = z.string().refine((value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, "Invalid date.");

export const stepLogPresetCountSchema = z.object({
  logId: z.string().min(1),
  familyMemberId: z.string().min(1),
  dateKey: dateKeySchema,
  presetId: z.string().min(1),
  delta: z.union([z.literal(1), z.literal(-1)]),
});

export const saveLogExtrasSelectionSchema = z.object({
  familyMemberId: z.string().min(1),
  dateKey: dateKeySchema,
  presetIds: z.array(z.string().min(1)).max(500).transform((ids) => [...new Set(ids)]),
});

export type LogPresetIngredientInput = z.infer<typeof logPresetIngredientSchema>;
export type CreateLogPresetInput = z.infer<typeof createLogPresetSchema>;
export type UpdateLogPresetInput = z.infer<typeof updateLogPresetSchema>;
export type DeleteLogPresetInput = z.infer<typeof deleteLogPresetSchema>;
export type StepLogPresetCountInput = z.infer<typeof stepLogPresetCountSchema>;
export type SaveLogExtrasSelectionInput = z.infer<typeof saveLogExtrasSelectionSchema>;
