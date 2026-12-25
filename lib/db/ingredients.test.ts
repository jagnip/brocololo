import { beforeEach, describe, expect, it, vi } from "vitest";
import { findIngredientIdentityDuplicate, getGroceryCategories } from "./ingredients";

vi.mock("./index", () => ({
  prisma: {
    ingredient: {
      findFirst: vi.fn(),
    },
    ingredientCategory: {
      findMany: vi.fn(),
    },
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
