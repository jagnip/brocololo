import { z } from "zod";

const optionalText = (max: number, message: string) =>
  z
    .string()
    .max(max, { message })
    .nullish()
    .transform((value) => {
      const trimmed = value?.trim();
      return trimmed ? trimmed : null;
    });

const optionalUrl = z
  .string()
  .trim()
  .url({ message: "Enter a valid URL (include https://)" })
  .nullish()
  .transform((value) => value || null);

const optionalNumber = z.preprocess(
  (value) => (value === "" || value === null || value === undefined ? undefined : Number(value)),
  z.number().nonnegative({ message: "Enter an amount of 0 or more" }).optional(),
);

const shoppingItemBaseSchema = z.object({
  name: z.string().trim().min(1, { message: "Enter an item name" }).max(200),
  brand: optionalText(100, "Keep brand name under 100 characters"),
  descriptor: optionalText(100, "Keep description under 100 characters"),
  icon: optionalText(200, "Icon filename is too long"),
  supermarketUrl: optionalUrl,
  categoryId: z.string().min(1, { message: "Choose a category" }),
  defaultAmount: optionalNumber,
  defaultUnitId: z.string().min(1, { message: "Choose a unit" }).nullish().transform((value) => value ?? null),
  additionalInfo: optionalText(200, "Keep notes under 200 characters"),
  substitutionNote: optionalText(200, "Keep substitutions under 200 characters"),
});

export const createShoppingItemSchema = shoppingItemBaseSchema;
export const updateShoppingItemSchema = shoppingItemBaseSchema.extend({
  shoppingItemId: z.string().min(1),
});
export const deleteShoppingItemSchema = z.object({
  shoppingItemId: z.string().min(1),
});

export type ShoppingItemPayload = z.infer<typeof shoppingItemBaseSchema>;
