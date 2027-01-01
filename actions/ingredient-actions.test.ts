import { beforeEach, describe, expect, it, vi } from "vitest";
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
import { redirect } from "next/navigation";
import {
  createIngredientAction,
  createIngredientInlineAction,
  createLogOnlyIngredientAction,
  getIngredientForEditAction,
  deleteIngredientAction,
  updateIngredientAction,
  updateIngredientInlineAction,
  updateLogOnlyIngredientAction,
  promoteLogOnlyIngredientAction,
} from "./ingredient-actions";
import type { IngredientFormValues } from "@/lib/validations/ingredient";
import { appendRedirectToastToPath } from "@/lib/messages";
import { requireUser } from "@/lib/auth/session";

vi.mock("next/navigation", () => ({
  // Keep redirect mocked so tests can assert target route.
  redirect: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  requireUser: vi.fn().mockResolvedValue({
    id: "user-test",
    clerkId: "clerk-test",
    email: null,
    isAdmin: false,
  }),
}));

vi.mock("@/lib/db/ingredients", () => ({
  getIngredientDeleteUsages: vi.fn(),
  isIngredientReferencedByActiveLogPreset: vi.fn(),
  deleteIngredient: vi.fn(),
  createIngredient: vi.fn(),
  createLogOnlyIngredient: vi.fn(),
  findAvailableSlug: vi.fn(),
  findIngredientIdentityDuplicate: vi.fn(),
  getGramsUnit: vi.fn(),
  getIngredientById: vi.fn(),
  getIngredientForEdit: vi.fn(),
  getIngredientCategorySlugById: vi.fn(),
  updateIngredient: vi.fn(),
  updateLogOnlyIngredient: vi.fn(),
  upsertIngredientUserCustomization: vi.fn(),
}));

describe("log-only ingredient actions", () => {
  const values = { name: "  Lunch  ", calories: 100, fats: 2, carbs: 3, proteins: 4 };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue({ id: "user-test", clerkId: "clerk-test", email: null, isAdmin: false });
  });

  it("validates and creates an owned ingredient", async () => {
    vi.mocked(createLogOnlyIngredient).mockResolvedValue({ id: "new", defaultUnitId: "g" });
    expect(await createLogOnlyIngredientAction(values)).toEqual({ type: "success", ingredient: { id: "new", defaultUnitId: "g" } });
    expect(createLogOnlyIngredient).toHaveBeenCalledWith("user-test", { ...values, name: "Lunch" });
    expect((await createLogOnlyIngredientAction({ ...values, calories: -1 })).type).toBe("error");
  });

  it("does not update an ingredient outside the user's log-only scope", async () => {
    vi.mocked(updateLogOnlyIngredient).mockResolvedValue(false);
    expect((await updateLogOnlyIngredientAction("other", values)).type).toBe("error");
    expect(updateLogOnlyIngredient).toHaveBeenCalledWith("user-test", "other", { ...values, name: "Lunch" });
  });

  it("rejects promotion of another user's ingredient", async () => {
    vi.mocked(getGramsUnit).mockResolvedValue({ id: "unit-g", name: "g" });
    vi.mocked(getIngredientById).mockResolvedValue({ id: "other", slug: "other", userId: "other-user", logOnly: true });
    expect((await promoteLogOnlyIngredientAction("other", makeValidIngredientFormValues())).type).toBe("error");
    expect(updateIngredient).not.toHaveBeenCalled();
  });

  it("loads full edit data in the current user's scope", async () => {
    const ingredient = makeIngredientRecord();
    vi.mocked(getIngredientForEdit).mockResolvedValue(ingredient);
    expect(await getIngredientForEditAction("ingredient-1")).toEqual({ type: "success", ingredient });
    expect(getIngredientForEdit).toHaveBeenCalledWith("user-test", "ingredient-1");
    vi.mocked(getIngredientForEdit).mockResolvedValue(null);
    expect((await getIngredientForEditAction("other")).type).toBe("error");
  });
});

function makeKnownPrismaError(code: string) {
  // Build an object that passes `instanceof PrismaClientKnownRequestError`.
  const error = Object.create(
    Prisma.PrismaClientKnownRequestError.prototype,
  ) as Prisma.PrismaClientKnownRequestError & { code: string };

  error.code = code;
  return error;
}

function makeValidIngredientFormValues(): IngredientFormValues {
  return {
    name: "Chicken Breast",
    brand: null,
    descriptor: null,
    icon: null,
    supermarketUrl: null,
    calories: 100,
    proteins: 20,
    fats: 1,
    carbs: 0,
    categoryId: "category-1",
    // Keep fixtures aligned with current ingredient schema requirements.
    defaultUnitId: "unit-g",
    groceryAdditionalInfo: null,
    grocerySubstitutionNote: null,
    unitConversions: [
      { unitId: "unit-g", gramsPerUnit: 1 },
      { unitId: "unit-cup", gramsPerUnit: 120 },
    ],
  };
}

function makeIngredientRecord() {
  return {
    id: "ingredient-1",
    userId: "user-test",
    logOnly: false,
    isGlobal: false,
    hasUserCustomization: false,
    name: "Chicken Breast",
    brand: null,
    descriptor: null,
    slug: "chicken-breast",
    icon: null,
    supermarketUrl: null,
    calories: 100,
    proteins: 20,
    fats: 1,
    carbs: 0,
    categoryId: "category-1",
    category: {
      id: "category-1",
      name: "Meat",
      slug: "meat",
      sortOrder: 0,
    },
    defaultUnitId: "unit-g",
    groceryIngredient: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    unitConversions: [
      {
        ingredientId: "ingredient-1",
        unitId: "unit-g",
        gramsPerUnit: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
        unit: {
          id: "unit-g",
          name: "g",
          namePlural: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
    ],
  };
}

describe("inline ingredient save actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getGramsUnit).mockResolvedValue({ id: "unit-g", name: "g" });
    vi.mocked(findAvailableSlug).mockResolvedValue("chicken-breast");
    vi.mocked(findIngredientIdentityDuplicate).mockResolvedValue(null);
    vi.mocked(getIngredientCategorySlugById).mockResolvedValue("poultry");
    vi.mocked(getIngredientById).mockResolvedValue({
      id: "ingredient-1",
      userId: "user-test",
      slug: "chicken-breast",
      logOnly: false,
    });
    vi.mocked(isIngredientReferencedByActiveLogPreset).mockResolvedValue(false);
  });

  it("creates ingredient inline and returns success payload", async () => {
    vi.mocked(createIngredient).mockResolvedValue(makeIngredientRecord());

    const result = await createIngredientInlineAction(makeValidIngredientFormValues());

    expect(result.type).toBe("success");
    if (result.type === "success") {
      expect(result.ingredient.id).toBe("ingredient-1");
    }
    expect(createIngredient).toHaveBeenCalledWith(
      "user-test",
      expect.objectContaining({ name: "Chicken Breast" }),
    );
    expect(redirect).not.toHaveBeenCalled();
  });

  it("creates global ingredient when admin selects shared catalog", async () => {
    vi.mocked(requireUser).mockResolvedValueOnce({
      id: "user-test",
      clerkId: "clerk-test",
      email: null,
      isAdmin: true,
    });
    vi.mocked(createIngredient).mockResolvedValue(makeIngredientRecord());
    vi.mocked(upsertIngredientUserCustomization).mockResolvedValue(
      makeIngredientRecord(),
    );

    await createIngredientInlineAction({
      ...makeValidIngredientFormValues(),
      visibility: "global",
      supermarketUrl: "https://shop.example.com/chicken",
      groceryAdditionalInfo: "organic",
      grocerySubstitutionNote: "turkey works too",
    });

    expect(createIngredient).toHaveBeenCalledWith(
      null,
      expect.objectContaining({
        name: "Chicken Breast",
        supermarketUrl: null,
        groceryAdditionalInfo: null,
        grocerySubstitutionNote: null,
      }),
    );
    expect(upsertIngredientUserCustomization).toHaveBeenCalledWith(
      "user-test",
      "ingredient-1",
      {
        supermarketUrl: "https://shop.example.com/chicken",
        groceryAdditionalInfo: "organic",
        grocerySubstitutionNote: "turkey works too",
      },
    );
  });

  it("creates private ingredient when admin selects private visibility", async () => {
    vi.mocked(requireUser).mockResolvedValueOnce({
      id: "user-test",
      clerkId: "clerk-test",
      email: null,
      isAdmin: true,
    });
    vi.mocked(createIngredient).mockResolvedValue(makeIngredientRecord());

    await createIngredientInlineAction({
      ...makeValidIngredientFormValues(),
      visibility: "private",
    });

    expect(createIngredient).toHaveBeenCalledWith(
      "user-test",
      expect.objectContaining({ name: "Chicken Breast" }),
    );
  });

  it("ignores global visibility for non-admin creates", async () => {
    vi.mocked(createIngredient).mockResolvedValue(makeIngredientRecord());

    await createIngredientInlineAction({
      ...makeValidIngredientFormValues(),
      visibility: "global",
    });

    expect(createIngredient).toHaveBeenCalledWith(
      "user-test",
      expect.objectContaining({ name: "Chicken Breast" }),
    );
  });

  it("normalizes descriptor before creating ingredient inline", async () => {
    vi.mocked(createIngredient).mockResolvedValue(makeIngredientRecord());

    await createIngredientInlineAction({
      ...makeValidIngredientFormValues(),
      descriptor: " (skinless) ",
    });

    expect(createIngredient).toHaveBeenCalledWith(
      "user-test",
      expect.objectContaining({ descriptor: "skinless" }),
    );
  });

  it("forwards grocery defaults when creating ingredient inline", async () => {
    vi.mocked(createIngredient).mockResolvedValue(makeIngredientRecord());

    await createIngredientInlineAction({
      ...makeValidIngredientFormValues(),
      groceryAdditionalInfo: "organic",
      grocerySubstitutionNote: "spinach works too",
    });

    expect(createIngredient).toHaveBeenCalledWith(
      "user-test",
      expect.objectContaining({
        groceryAdditionalInfo: "organic",
        grocerySubstitutionNote: "spinach works too",
      }),
    );
  });

  it("uses name, descriptor, brand, and category slug when generating slugs", async () => {
    vi.mocked(createIngredient).mockResolvedValue(makeIngredientRecord());

    await createIngredientInlineAction({
      ...makeValidIngredientFormValues(),
      brand: "Tesco",
      descriptor: "boneless",
    });

    expect(findAvailableSlug).toHaveBeenCalledWith(
      {
        name: "Chicken Breast",
        descriptor: "boneless",
        brand: "Tesco",
        categorySlug: "poultry",
      },
      {
        ownerUserId: "user-test",
        excludeIngredientId: undefined,
      },
    );
  });

  it("blocks duplicate ingredient identity on create", async () => {
    vi.mocked(findIngredientIdentityDuplicate).mockResolvedValue({
      id: "existing-ingredient",
    });

    const result = await createIngredientInlineAction({
      ...makeValidIngredientFormValues(),
      descriptor: "boneless",
    });

    expect(result).toEqual({
      type: "error",
      message: "Chicken Breast (boneless) already exists",
    });
    expect(createIngredient).not.toHaveBeenCalled();
  });

  it("allows same name with a different descriptor", async () => {
    vi.mocked(createIngredient).mockResolvedValue(makeIngredientRecord());

    await createIngredientInlineAction({
      ...makeValidIngredientFormValues(),
      descriptor: "skinless",
    });

    expect(findIngredientIdentityDuplicate).toHaveBeenCalledWith({
      name: "Chicken Breast",
      descriptor: "skinless",
      brand: null,
      categoryId: "category-1",
      ownerUserId: "user-test",
      excludeIngredientId: undefined,
    });
    expect(createIngredient).toHaveBeenCalled();
  });

  it("allows same name and descriptor with a different brand", async () => {
    vi.mocked(createIngredient).mockResolvedValue(makeIngredientRecord());

    await createIngredientInlineAction({
      ...makeValidIngredientFormValues(),
      brand: "Tesco",
      descriptor: "boneless",
    });

    expect(findIngredientIdentityDuplicate).toHaveBeenCalledWith({
      name: "Chicken Breast",
      descriptor: "boneless",
      brand: "Tesco",
      categoryId: "category-1",
      ownerUserId: "user-test",
      excludeIngredientId: undefined,
    });
    expect(createIngredient).toHaveBeenCalled();
  });

  it("allows same name+descriptor+brand in a different category", async () => {
    // Same identity in another category should not be treated as a duplicate.
    vi.mocked(findIngredientIdentityDuplicate).mockResolvedValue(null);
    vi.mocked(createIngredient).mockResolvedValue(makeIngredientRecord());

    await createIngredientInlineAction({
      ...makeValidIngredientFormValues(),
      brand: "Tesco",
      descriptor: "boneless",
      categoryId: "category-2",
    });

    expect(findIngredientIdentityDuplicate).toHaveBeenCalledWith({
      name: "Chicken Breast",
      descriptor: "boneless",
      brand: "Tesco",
      categoryId: "category-2",
      ownerUserId: "user-test",
      excludeIngredientId: undefined,
    });
    expect(createIngredient).toHaveBeenCalled();
  });

  it("updates ingredient inline and returns success payload", async () => {
    vi.mocked(updateIngredient).mockResolvedValue({
      ingredient: makeIngredientRecord(),
      fallbackStats: { updatedRows: 0, updatedRecipes: 0 },
    });

    const result = await updateIngredientInlineAction(
      "ingredient-1",
      makeValidIngredientFormValues(),
    );

    expect(result.type).toBe("success");
    if (result.type === "success") {
      expect(result.ingredient.id).toBe("ingredient-1");
    }
    expect(redirect).not.toHaveBeenCalled();
  });

  it("returns success with fallback stats when removed conversions are in use", async () => {
    vi.mocked(updateIngredient).mockResolvedValue({
      ingredient: makeIngredientRecord(),
      fallbackStats: { updatedRows: 2, updatedRecipes: 1 },
    });

    const result = await updateIngredientInlineAction(
      "ingredient-1",
      makeValidIngredientFormValues(),
    );

    expect(result).toEqual({
      type: "success",
      ingredient: expect.objectContaining({ id: "ingredient-1" }),
      conversionFallback: { updatedRows: 2, updatedRecipes: 1 },
    });
    expect(updateIngredient).toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("saves shopping overlay for non-admin editing a global ingredient", async () => {
    vi.mocked(getIngredientById).mockResolvedValue({
      id: "ingredient-global",
      userId: null,
      slug: "tomato",
      logOnly: false,
    });
    vi.mocked(upsertIngredientUserCustomization).mockResolvedValue(
      makeIngredientRecord(),
    );

    const result = await updateIngredientInlineAction("ingredient-global", {
      ...makeValidIngredientFormValues(),
      supermarketUrl: "https://shop.example.com/tomato",
      groceryAdditionalInfo: "organic",
    });

    expect(result.type).toBe("success");
    expect(upsertIngredientUserCustomization).toHaveBeenCalledWith(
      "user-test",
      "ingredient-global",
      {
        supermarketUrl: "https://shop.example.com/tomato",
        groceryAdditionalInfo: "organic",
        grocerySubstitutionNote: null,
      },
    );
    expect(updateIngredient).not.toHaveBeenCalled();
  });

  it("updates canonical fields and overlay when admin edits a global ingredient", async () => {
    vi.mocked(requireUser).mockResolvedValueOnce({
      id: "user-test",
      clerkId: "clerk-test",
      email: null,
      isAdmin: true,
    });
    vi.mocked(getIngredientById).mockResolvedValue({
      id: "ingredient-global",
      userId: null,
      slug: "tomato",
      logOnly: false,
    });
    vi.mocked(updateIngredient).mockResolvedValue({
      ingredient: makeIngredientRecord(),
      fallbackStats: { updatedRows: 0, updatedRecipes: 0 },
    });
    vi.mocked(upsertIngredientUserCustomization).mockResolvedValue(
      makeIngredientRecord(),
    );

    const result = await updateIngredientInlineAction("ingredient-global", {
      ...makeValidIngredientFormValues(),
      supermarketUrl: "https://shop.example.com/tomato",
      grocerySubstitutionNote: "cherry tomato",
    });

    expect(result.type).toBe("success");
    expect(updateIngredient).toHaveBeenCalledWith(
      "ingredient-global",
      expect.objectContaining({
        supermarketUrl: null,
        groceryAdditionalInfo: null,
        grocerySubstitutionNote: null,
      }),
      { gramsUnitId: "unit-g" },
    );
    expect(upsertIngredientUserCustomization).toHaveBeenCalledWith(
      "user-test",
      "ingredient-1",
      {
        supermarketUrl: "https://shop.example.com/tomato",
        groceryAdditionalInfo: null,
        grocerySubstitutionNote: "cherry tomato",
      },
    );
  });
});

describe("page ingredient save actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getGramsUnit).mockResolvedValue({ id: "unit-g", name: "g" });
    vi.mocked(findAvailableSlug).mockResolvedValue("chicken-breast");
    vi.mocked(findIngredientIdentityDuplicate).mockResolvedValue(null);
    vi.mocked(getIngredientCategorySlugById).mockResolvedValue("poultry");
    vi.mocked(getIngredientById).mockResolvedValue({
      id: "ingredient-1",
      userId: "user-test",
      slug: "chicken-breast",
      logOnly: false,
    });
  });

  it("redirects after successful create in page flow", async () => {
    vi.mocked(createIngredient).mockResolvedValue(makeIngredientRecord());

    const result = await createIngredientAction(makeValidIngredientFormValues());

    // Redirect is terminal in production; mocked here for assertion.
    expect(result).toBeUndefined();
    expect(redirect).toHaveBeenCalledWith(
      appendRedirectToastToPath(ROUTES.ingredients, "ingredientCreated"),
    );
  });

  it("redirects after successful update in page flow", async () => {
    vi.mocked(updateIngredient).mockResolvedValue({
      ingredient: makeIngredientRecord(),
      fallbackStats: { updatedRows: 0, updatedRecipes: 0 },
    });

    const result = await updateIngredientAction(
      "ingredient-1",
      makeValidIngredientFormValues(),
    );

    // Redirect is terminal in production; mocked here for assertion.
    expect(result).toBeUndefined();
    expect(redirect).toHaveBeenCalledWith(
      appendRedirectToastToPath(ROUTES.ingredients, "ingredientUpdated"),
    );
  });

  it("blocks update when identity collides with another ingredient", async () => {
    vi.mocked(findIngredientIdentityDuplicate).mockResolvedValue({
      id: "other-ingredient",
    });

    const result = await updateIngredientAction("ingredient-1", {
      ...makeValidIngredientFormValues(),
      descriptor: "boneless",
    });

    expect(result).toEqual({
      type: "error",
      message: "Chicken Breast (boneless) already exists",
    });
    expect(updateIngredient).not.toHaveBeenCalled();
  });

  it("does not block an update against its own identity", async () => {
    vi.mocked(updateIngredient).mockResolvedValue({
      ingredient: makeIngredientRecord(),
      fallbackStats: { updatedRows: 0, updatedRecipes: 0 },
    });

    await updateIngredientAction("ingredient-1", makeValidIngredientFormValues());

    expect(findIngredientIdentityDuplicate).toHaveBeenCalledWith({
      name: "Chicken Breast",
      descriptor: null,
      brand: null,
      categoryId: "category-1",
      ownerUserId: "user-test",
      excludeIngredientId: "ingredient-1",
    });
    expect(updateIngredient).toHaveBeenCalled();
  });

  it("returns duplicate identity message for Prisma unique constraint races", async () => {
    vi.mocked(createIngredient).mockRejectedValue(makeKnownPrismaError("P2002"));

    const result = await createIngredientAction({
      ...makeValidIngredientFormValues(),
      brand: "Tesco",
      descriptor: "boneless",
    });

    expect(result).toEqual({
      type: "error",
      message: "Chicken Breast (boneless) (Tesco) already exists",
    });
  });
});

describe("deleteIngredientAction", () => {
  const ingredientId = "ingredient-1";

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getIngredientById).mockResolvedValue({
      id: ingredientId,
      userId: "user-test",
      slug: "chicken-breast",
      logOnly: false,
    });
  });

  it("blocks delete when ingredient is used by recipes", async () => {
    vi.mocked(getIngredientDeleteUsages).mockResolvedValue([
      { recipeName: "Pasta", recipeSlug: "pasta" },
      { recipeName: "Soup", recipeSlug: "soup" },
    ]);

    const result = await deleteIngredientAction(ingredientId);

    expect(result).toEqual({
      type: "error",
      message: "Can't delete this ingredient because it's used in: Pasta, Soup.",
    });
    expect(deleteIngredient).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("limits recipe list in error message and shows overflow count", async () => {
    vi.mocked(getIngredientDeleteUsages).mockResolvedValue([
      { recipeName: "A", recipeSlug: "a" },
      { recipeName: "B", recipeSlug: "b" },
      { recipeName: "C", recipeSlug: "c" },
      { recipeName: "D", recipeSlug: "d" },
      { recipeName: "E", recipeSlug: "e" },
      { recipeName: "F", recipeSlug: "f" },
    ]);

    const result = await deleteIngredientAction(ingredientId);

    expect(result).toEqual({
      type: "error",
      message:
        "Can't delete this ingredient because it's used in: A, B, C, D, E and 1 more.",
    });
    expect(deleteIngredient).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("deletes ingredient and redirects when no usages exist", async () => {
    vi.mocked(getIngredientDeleteUsages).mockResolvedValue([]);
    vi.mocked(deleteIngredient).mockResolvedValue({ id: ingredientId });

    const result = await deleteIngredientAction(ingredientId);

    // redirect is terminal; mocked version returns undefined in tests.
    expect(result).toBeUndefined();
    expect(deleteIngredient).toHaveBeenCalledWith(ingredientId);
    expect(redirect).toHaveBeenCalledWith(ROUTES.ingredients);
  });

  it("blocks deletion when an active log preset references the ingredient", async () => {
    vi.mocked(getIngredientDeleteUsages).mockResolvedValue([]);
    vi.mocked(isIngredientReferencedByActiveLogPreset).mockResolvedValue(true);

    await expect(deleteIngredientAction(ingredientId)).resolves.toEqual({
      type: "error",
      message: "Can't delete this ingredient because it's used in an active log preset.",
    });
    expect(deleteIngredient).not.toHaveBeenCalled();
  });

  it("returns foreign-key error message for Prisma P2003", async () => {
    vi.mocked(getIngredientDeleteUsages).mockResolvedValue([]);
    vi.mocked(isIngredientReferencedByActiveLogPreset).mockResolvedValue(false);
    vi.mocked(deleteIngredient).mockRejectedValue(makeKnownPrismaError("P2003"));

    const result = await deleteIngredientAction(ingredientId);

    expect(result).toEqual({
      type: "error",
      message: "Can't delete this ingredient because it's used elsewhere",
    });
    expect(redirect).not.toHaveBeenCalled();
  });

  it("returns not-found message for Prisma P2025", async () => {
    vi.mocked(getIngredientDeleteUsages).mockResolvedValue([]);
    vi.mocked(isIngredientReferencedByActiveLogPreset).mockResolvedValue(false);
    vi.mocked(deleteIngredient).mockRejectedValue(makeKnownPrismaError("P2025"));

    const result = await deleteIngredientAction(ingredientId);

    expect(result).toEqual({
      type: "error",
      message: "Ingredient no longer exists",
    });
    expect(redirect).not.toHaveBeenCalled();
  });

  it("returns generic error for unexpected failures", async () => {
    vi.mocked(getIngredientDeleteUsages).mockResolvedValue([]);
    vi.mocked(isIngredientReferencedByActiveLogPreset).mockResolvedValue(false);
    vi.mocked(deleteIngredient).mockRejectedValue(new Error("boom"));

    const result = await deleteIngredientAction(ingredientId);

    expect(result).toEqual({
      type: "error",
      message: "Couldn't delete ingredient. Try again.",
    });
    expect(redirect).not.toHaveBeenCalled();
  });
});
