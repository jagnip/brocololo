import { describe, expect, it } from "vitest";
import { createIngredientListSchema, renameIngredientListSchema } from "./ingredient-list";

describe("saved list names", () => {
  it.each([60, 61])("applies the same length limit on create and rename (%i)", (length) => {
    const name = "a".repeat(length);
    expect(createIngredientListSchema.safeParse({ name }).success).toBe(length <= 60);
    expect(renameIngredientListSchema.safeParse({ listId: "list", name }).success).toBe(length <= 60);
  });
});
