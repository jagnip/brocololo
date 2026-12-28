import { beforeEach, describe, expect, it, vi } from "vitest";
import { findIngredientIdentityDuplicate, getGroceryCategories, getIngredientForEdit } from "./ingredients";

vi.mock("./index", () => ({
  prisma: {
    ingredient: {
      findFirst: vi.fn(),
    },
    ingredientCategory: {
      findMany: vi.fn(),
    },
    ingredientUserCustomization: { findMany: vi.fn() },
  },
}));

import { prisma } from "./index";

describe("findIngredientIdentityDuplicate", () => {
  const findFirstMock = vi.mocked(prisma.ingredient.findFirst);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("checks ingredient identity case-insensitively", async () => {
    findFirstMock.mockResolvedValue({
      id: "ingredient-1",
      userId: "user-1",
      logOnly: false,
      name: "Chicken thighs",
      slug: "chicken-thighs",
      icon: null,
      brand: "Tesco",
      descriptor: "Boneless",
      supermarketUrl: null,
      calories: 0,
      proteins: 0,
      fats: 0,
      carbs: 0,
      categoryId: "category-1",
      defaultUnitId: null,
    });

    const result = await findIngredientIdentityDuplicate({
      name: "Chicken thighs",
      descriptor: "Boneless",
      brand: "Tesco",
      categoryId: "category-1",
      ownerUserId: "user-1",
    });

    expect(findFirstMock).toHaveBeenCalledWith({
      where: {
        name: { equals: "Chicken thighs", mode: "insensitive" },
        descriptor: { equals: "Boneless", mode: "insensitive" },
        brand: { equals: "Tesco", mode: "insensitive" },
        categoryId: "category-1",
        userId: "user-1",
      },
      select: { id: true },
    });
    expect(result?.id).toBe("ingredient-1");
  });

  it("keeps null descriptor and brand as null identity parts", async () => {
    findFirstMock.mockResolvedValue(null);

    await findIngredientIdentityDuplicate({
      name: "Chicken thighs",
      descriptor: null,
      brand: null,
      categoryId: "category-1",
      ownerUserId: null,
      excludeIngredientId: "current-ingredient",
    });

    expect(findFirstMock).toHaveBeenCalledWith({
      where: {
        name: { equals: "Chicken thighs", mode: "insensitive" },
        descriptor: null,
        brand: null,
        categoryId: "category-1",
        userId: null,
        id: { not: "current-ingredient" },
      },
      select: { id: true },
    });
  });

  it("scopes duplicate check by categoryId", async () => {
    findFirstMock.mockResolvedValue(null);

    await findIngredientIdentityDuplicate({
      name: "Apple",
      descriptor: null,
      brand: null,
      categoryId: "cat-fruits",
      ownerUserId: "user-1",
    });

    expect(findFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ categoryId: "cat-fruits" }),
      }),
    );
  });
});

describe("getGroceryCategories", () => {
  it("includes Shopping-item-only aisles in canonical order", async () => {
    await getGroceryCategories();

    // No applicability filter: grocery sections span every configured aisle.
    expect(prisma.ingredientCategory.findMany).toHaveBeenCalledWith({
      orderBy: { sortOrder: "asc" },
    });
  });
});

describe("getIngredientForEdit", () => {
  it("loads shared and owned ingredients with the requesting user's overlay", async () => {
    const ingredient = {
      id: "one", userId: null, logOnly: false, name: "Milk", slug: "milk",
      icon: "milk.svg", brand: null, descriptor: null, supermarketUrl: null,
      calories: 50, proteins: 3, fats: 2, carbs: 5, categoryId: "dairy", defaultUnitId: "g",
      category: { id: "dairy", name: "Dairy", slug: "dairy", sortOrder: 1 },
      unitConversions: [{ ingredientId: "one", unitId: "g", gramsPerUnit: 1, unit: { id: "g", name: "g", namePlural: null } }],
      groceryIngredient: null,
    };
    vi.mocked(prisma.ingredient.findFirst).mockResolvedValue(ingredient);
    vi.mocked(prisma.ingredientUserCustomization.findMany).mockResolvedValue([{
      id: "overlay", userId: "owner", ingredientId: "one", supermarketUrl: "https://example.com", additionalInfo: "note", substitutionNote: null,
    }]);
    const result = await getIngredientForEdit("owner", "one");
    expect(prisma.ingredient.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "one", OR: [{ userId: null, logOnly: false }, { userId: "owner" }] },
    }));
    expect(result).toMatchObject({ id: "one", icon: "milk.svg", supermarketUrl: "https://example.com", category: { id: "dairy" }, unitConversions: [{ unitId: "g" }] });
  });

  it("returns null for a missing or invisible ingredient", async () => {
    vi.mocked(prisma.ingredient.findFirst).mockResolvedValue(null);
    expect(await getIngredientForEdit("owner", "other")).toBeNull();
  });
});
