import { isValidElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ShareRecipePageContainer, getShareRecipeMetadata } from "./share-recipe-page-container";
import { ShareRecipePage } from "./share-recipe-page";
import {
  createMockIngredient,
  createMockRecipe,
  createMockRecipeIngredient,
} from "@/lib/tests/test-helpers";
import type { IngredientType } from "@/types/ingredient";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("@/lib/db/recipe-share", () => ({
  resolveRecipeShare: vi.fn(),
}));

vi.mock("@/lib/db/recipes", () => ({
  getRecipeById: vi.fn(),
}));

vi.mock("@/lib/app-origin", () => ({
  getAppOrigin: async () => "https://app.example.com",
}));

vi.mock("@/lib/db/ingredients", () => ({
  getIngredients: vi.fn(),
}));

import { resolveRecipeShare } from "@/lib/db/recipe-share";
import { getRecipeById } from "@/lib/db/recipes";
import { getIngredients } from "@/lib/db/ingredients";

const used = createMockIngredient({ id: "ing-used", name: "Chicken thighs" });
const unused = createMockIngredient({ id: "ing-unused", name: "Someone else's secret sauce" });

function householdRecipe() {
  const row = createMockRecipeIngredient({
    id: "ri-1",
    ingredient: used,
    nutritionTarget: "PRIMARY_ONLY", // an adjustment for a household member
  });
  return createMockRecipe({
    ingredients: [row],
    memberPortions: [{ recipeId: "recipe-1", familyMemberId: "family-member-1", multiplier: 2 }],
    memberPreferences: [{ familyMemberId: "family-member-1", preference: "LOVE" }],
    instructions: [
      {
        id: "step-1",
        recipeId: "recipe-1",
        position: 0,
        text: "Cook.",
        ingredients: [{ instructionId: "step-1", recipeIngredientId: "ri-1", recipeIngredient: row }],
      },
    ] as never,
  });
}

describe("ShareRecipePageContainer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(resolveRecipeShare).mockResolvedValue({
      shareId: "share-1",
      recipeId: "recipe-1",
      userId: "owner-1",
    });
    vi.mocked(getRecipeById).mockResolvedValue(householdRecipe());
    vi.mocked(getIngredients).mockResolvedValue([used, unused] as never);
  });

  it("shows not found for a stopped or unknown link", async () => {
    vi.mocked(resolveRecipeShare).mockResolvedValue(null);

    await expect(ShareRecipePageContainer({ token: "gone" })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(getRecipeById).not.toHaveBeenCalled();
  });

  it("shows not found when the recipe no longer exists", async () => {
    vi.mocked(getRecipeById).mockResolvedValue(null);

    await expect(ShareRecipePageContainer({ token: "tok" })).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("loads the recipe as its owner", async () => {
    await ShareRecipePageContainer({ token: "tok" });

    expect(getRecipeById).toHaveBeenCalledWith("owner-1", "recipe-1");
  });

  it("sends the page no household data", async () => {
    const element = await ShareRecipePageContainer({ token: "tok" });

    expect(isValidElement(element) && element.type === ShareRecipePage).toBe(true);
    const { recipe } = (element as React.ReactElement<React.ComponentProps<typeof ShareRecipePage>>).props;
    expect(recipe.memberPortions).toEqual([]);
    expect(recipe.memberPreferences).toEqual([]);
    expect(recipe.audienceMembers).toEqual([]);
    expect(recipe.ingredients.flatMap((row) => row.memberAdjustments)).toEqual([]);
    expect(
      recipe.instructions.flatMap((step) =>
        step.ingredients.flatMap((link) => link.recipeIngredient.memberAdjustments),
      ),
    ).toEqual([]);
  });

  it("sends only the catalog entries the recipe uses", async () => {
    const element = await ShareRecipePageContainer({ token: "tok" });

    const { ingredients } = (element as React.ReactElement<React.ComponentProps<typeof ShareRecipePage>>).props;
    expect(ingredients.map((ingredient) => ingredient.id)).toEqual(["ing-used"]);
  });

  describe("link preview", () => {
    it("names the recipe and describes it", async () => {
      vi.mocked(getRecipeById).mockResolvedValue({
        ...householdRecipe(),
        name: "Lemon chicken",
        handsOnTime: 20,
        totalTime: 45,
        images: [
          { id: "i1", recipeId: "recipe-1", url: "https://img.example/a.jpg", isCover: false, createdAt: new Date() },
          { id: "i2", recipeId: "recipe-1", url: "https://img.example/cover.jpg", isCover: true, createdAt: new Date() },
        ],
      });

      const metadata = await getShareRecipeMetadata("tok");

      expect(metadata.title).toBe("Lemon chicken");
      expect(metadata.description).toBe("Hands-on 20 min · Total 45 min");
      expect(metadata.openGraph).toMatchObject({
        title: "Lemon chicken",
        siteName: "Turniply",
        images: [{ url: "https://img.example/cover.jpg" }],
      });
    });

    it("falls back to the Turniply icon when the recipe has no photo", async () => {
      vi.mocked(getRecipeById).mockResolvedValue({ ...householdRecipe(), images: [] });

      const metadata = await getShareRecipeMetadata("tok");

      expect(metadata.openGraph).toMatchObject({
        images: [{ url: "https://app.example.com/share-preview.png" }],
      });
      expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
    });

    it("stays empty and hidden for a stopped or unknown link", async () => {
      vi.mocked(resolveRecipeShare).mockResolvedValue(null);

      const metadata = await getShareRecipeMetadata("gone");

      expect(metadata.title).toBeUndefined();
      expect(metadata.robots).toEqual({ index: false, follow: false });
      expect(getRecipeById).not.toHaveBeenCalled();
    });

    it("never puts household details in the preview", async () => {
      const metadata = await getShareRecipeMetadata("tok");

      const text = JSON.stringify(metadata);
      expect(text).not.toContain("family-member-1");
      expect(text).not.toContain("owner-1");
    });
  });
});
