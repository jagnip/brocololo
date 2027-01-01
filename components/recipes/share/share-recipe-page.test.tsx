import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it } from "vitest";
import { ShareRecipePage } from "./share-recipe-page";
import { toStandardPortionRecipe } from "@/lib/recipes/standard-portion";
import {
  createMockCategory,
  createMockIngredient,
  createMockIngredientUnit,
  createMockRecipe,
  createMockRecipeIngredient,
  createMockUnit,
} from "@/lib/tests/test-helpers";
import type { IngredientType } from "@/types/ingredient";
import type { RecipeType } from "@/types/recipe";

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

const grams = createMockUnit({ id: "unit-g", name: "grams" });
const millilitres = createMockUnit({ id: "unit-ml", name: "ml" });
const tablespoon = createMockUnit({ id: "unit-tbsp", name: "tablespoon", namePlural: "tablespoons" });
const toTaste = createMockUnit({ id: "unit-taste", name: "to taste" });

// Nutrition is chosen so totals divide evenly by the 4 servings:
// 760 kcal, 44 g fat, 12 g carbs, 128 g protein → 190 kcal, 11 g fat, 3 g carbs, 32 g protein each.
const chicken = createMockIngredient({
  id: "ing-chicken",
  name: "Chicken thighs",
  descriptor: "skinless, boneless",
  brand: "Tesco",
  calories: 100,
  proteins: 24,
  fats: 4,
  carbs: 0,
  unitConversions: [createMockIngredientUnit("ing-chicken", "unit-g", 1, "grams")],
});
const milk = createMockIngredient({
  id: "ing-milk",
  name: "Milk",
  calories: 40,
  proteins: 3.2,
  fats: 1.6,
  carbs: 4.8,
  unitConversions: [createMockIngredientUnit("ing-milk", "unit-ml", 1, "ml")],
});
const oil = createMockIngredient({
  id: "ing-oil",
  name: "Olive oil",
  calories: 800,
  proteins: 0,
  fats: 100,
  carbs: 0,
  unitConversions: [createMockIngredientUnit("ing-oil", "unit-tbsp", 10, "tablespoon")],
});
const salt = createMockIngredient({
  id: "ing-salt",
  name: "Salt",
  calories: 0,
  proteins: 0,
  fats: 0,
  carbs: 0,
  unitConversions: [createMockIngredientUnit("ing-salt", "unit-taste", 1, "to taste")],
});
const catalog = [chicken, milk, oil, salt] as unknown as IngredientType[];

function buildRecipe(): RecipeType {
  const chickenRow = createMockRecipeIngredient({
    id: "ri-chicken",
    position: 0,
    amount: 500,
    unit: grams,
    unitId: grams.id,
    ingredient: chicken,
    additionalInfo: "room temperature",
    // Household data: this adjustment skips the chicken for one member.
    nutritionTarget: "SECONDARY_ONLY",
  });
  const milkRow = createMockRecipeIngredient({
    id: "ri-milk",
    position: 1,
    amount: 250,
    unit: millilitres,
    unitId: millilitres.id,
    ingredient: milk,
  });
  const oilRow = createMockRecipeIngredient({
    id: "ri-oil",
    position: 2,
    amount: 2,
    unit: tablespoon,
    unitId: tablespoon.id,
    ingredient: oil,
    groupId: "group-marinade",
    group: { id: "group-marinade", recipeId: "recipe-1", name: "Marinade", position: 0 },
  });
  const saltRow = createMockRecipeIngredient({
    id: "ri-salt",
    position: 3,
    amount: null,
    unit: toTaste,
    unitId: toTaste.id,
    ingredient: salt,
  });

  return createMockRecipe({
    name: "Chicken kebab",
    servings: 4,
    handsOnTime: 15,
    totalTime: 40,
    notes: ["Serve with lemon"],
    categories: [createMockCategory({ name: "Dinner", type: "MEAL_OCCASION" })],
    ingredientGroups: [{ id: "group-marinade", recipeId: "recipe-1", name: "Marinade", position: 0 }],
    ingredients: [chickenRow, milkRow, oilRow, saltRow],
    instructions: [
      {
        id: "step-1",
        recipeId: "recipe-1",
        position: 0,
        text: "Marinate the chicken for 30 minutes.",
        ingredients: [
          { instructionId: "step-1", recipeIngredientId: "ri-chicken", recipeIngredient: chickenRow },
        ],
      },
      {
        id: "step-2",
        recipeId: "recipe-1",
        position: 1,
        text: "Grill until golden.",
        ingredients: [],
      },
    ] as unknown as RecipeType["instructions"],
    // More household data that must never reach the page.
    memberPortions: [{ recipeId: "recipe-1", familyMemberId: "family-member-1", multiplier: 2 }],
    memberPreferences: [{ familyMemberId: "family-member-1", preference: "LOVE" }],
  });
}

function renderPage() {
  return render(
    <ShareRecipePage recipe={toStandardPortionRecipe(buildRecipe())} ingredients={catalog} />,
  );
}

function ingredientRow(name: string) {
  // Steps list their ingredients too, so look only inside the Ingredients section.
  const section = within(screen.getByRole("region", { name: "Ingredients" }));
  const row = section.getByText(name).closest("li");
  if (!row) throw new Error(`No ingredient row for ${name}`);
  return within(row);
}

function portionInputs() {
  return screen.getAllByRole("spinbutton", { name: "Portions" }) as HTMLInputElement[];
}

describe("ShareRecipePage", () => {
  describe("header and details", () => {
    it("shows the recipe name, times and categories", () => {
      renderPage();

      expect(screen.getAllByText("Chicken kebab").length).toBeGreaterThan(0);
      expect(screen.getByText("Hands-on: 15 min")).toBeInTheDocument();
      expect(screen.getByText("Total: 40 min")).toBeInTheDocument();
      expect(screen.getByText("Dinner")).toBeInTheDocument();
    });

    it("links the logo to the landing page", () => {
      renderPage();

      expect(screen.getByRole("link", { name: "Turniply" })).toHaveAttribute("href", "/");
    });

    it("shows the steps and the author's notes", () => {
      renderPage();

      expect(screen.getByText("Marinate the chicken for 30 minutes.")).toBeInTheDocument();
      expect(screen.getByText("Grill until golden.")).toBeInTheDocument();
      expect(screen.getByText("Serve with lemon")).toBeInTheDocument();
    });
  });

  describe("ingredients", () => {
    it("starts at the recipe's own portions with the amounts as written", () => {
      renderPage();

      expect(portionInputs().map((input) => input.value)).toEqual(["4", "4"]);
      expect(ingredientRow("Chicken thighs").getByText("500 grams")).toBeInTheDocument();
      expect(ingredientRow("Milk").getByText("250 ml")).toBeInTheDocument();
      expect(ingredientRow("Olive oil").getByText("2 tablespoons")).toBeInTheDocument();
    });

    it("groups ingredients under the author's headings", () => {
      renderPage();

      const section = within(screen.getByRole("region", { name: "Ingredients" }));
      const heading = section.getByText("Marinade");
      expect(heading.parentElement).toContainElement(section.getByText("Olive oil"));
      expect(heading.parentElement).not.toContainElement(section.getByText("Milk"));
    });

    it("scales every amount when portions change", async () => {
      const user = userEvent.setup();
      renderPage();

      await user.click(screen.getAllByRole("button", { name: "Fewer portions" })[0]);

      expect(portionInputs().map((input) => input.value)).toEqual(["3", "3"]);
      expect(ingredientRow("Chicken thighs").getByText("375 grams")).toBeInTheDocument();
    });

    it("rounds grams and millilitres to whole numbers and other units to one decimal", async () => {
      const user = userEvent.setup();
      renderPage();

      await user.click(screen.getAllByRole("button", { name: "Fewer portions" })[0]);

      // 250 ml × 3 / 4 = 187.5, 2 tablespoons × 3 / 4 = 1.5
      expect(ingredientRow("Milk").getByText("188 ml")).toBeInTheDocument();
      expect(ingredientRow("Olive oil").getByText("1.5 tablespoons")).toBeInTheDocument();
    });

    it("uses the singular unit for exactly one", async () => {
      const user = userEvent.setup();
      renderPage();

      const fewer = screen.getAllByRole("button", { name: "Fewer portions" })[0];
      await user.click(fewer);
      await user.click(fewer);

      // 2 tablespoons × 2 / 4 = 1
      expect(ingredientRow("Olive oil").getByText("1 tablespoon")).toBeInTheDocument();
    });

    it("shows an ingredient without an amount by its unit", () => {
      renderPage();

      expect(ingredientRow("Salt").getByText("to taste")).toBeInTheDocument();
    });

    it("shows the description and brand under the name", () => {
      renderPage();

      expect(ingredientRow("Chicken thighs").getByText("Skinless, boneless · Tesco")).toBeInTheDocument();
    });

    it("shows a note on its ingredient", () => {
      renderPage();

      expect(ingredientRow("Chicken thighs").getByText("room temperature")).toBeInTheDocument();
      expect(ingredientRow("Milk").queryByText("room temperature")).not.toBeInTheDocument();
    });

    it("shows the amounts of a step's ingredients and scales them too", async () => {
      const user = userEvent.setup();
      renderPage();
      const step = () => screen.getByText("Marinate the chicken for 30 minutes.").closest("li");

      expect(step()).toHaveTextContent("Chicken thighs 500 grams");
      await user.click(screen.getAllByRole("button", { name: "Fewer portions" })[0]);

      expect(step()).toHaveTextContent("Chicken thighs 375 grams");
    });

    it("shows ingredients as read-only cards", () => {
      renderPage();

      expect(screen.queryByLabelText(/^Amount of/)).not.toBeInTheDocument();
      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Note for/ })).not.toBeInTheDocument();
    });
  });

  describe("nutrition", () => {
    it("shows one standard portion", () => {
      renderPage();

      const nutrition = within(screen.getByRole("group", { name: "Nutrition" }));
      expect(nutrition.getByText("190 kcal")).toBeInTheDocument();
      expect(nutrition.getByText("11g fat")).toBeInTheDocument();
      expect(nutrition.getByText("3g carbs")).toBeInTheDocument();
      expect(nutrition.getByText("32g protein")).toBeInTheDocument();
    });

    it("keeps nutrition per portion when portions change", async () => {
      const user = userEvent.setup();
      renderPage();

      await user.click(screen.getAllByRole("button", { name: "Fewer portions" })[0]);

      const nutrition = within(screen.getByRole("group", { name: "Nutrition" }));
      expect(nutrition.getByText("190 kcal")).toBeInTheDocument();
    });

    it("can show the whole batch", async () => {
      const user = userEvent.setup();
      renderPage();

      await user.click(screen.getAllByRole("button", { name: "Fewer portions" })[0]);
      await user.click(screen.getByRole("radio", { name: "All 3" }));

      const nutrition = within(screen.getByRole("group", { name: "Nutrition" }));
      expect(nutrition.getByText("570 kcal")).toBeInTheDocument();
      expect(nutrition.getByText("33g fat")).toBeInTheDocument();
      expect(nutrition.getByText("9g carbs")).toBeInTheDocument();
      expect(nutrition.getByText("96g protein")).toBeInTheDocument();
    });

    it("keeps portions and per-portion nutrition in the bar for phones", () => {
      renderPage();

      const bar = within(screen.getByRole("group", { name: "Portions and nutrition summary" }));
      expect(bar.getByRole("spinbutton", { name: "Portions" })).toHaveValue(4);
      expect(bar.getByText("190 kcal")).toBeInTheDocument();
      expect(bar.getByText(/11g fat/)).toBeInTheDocument();
    });
  });

  describe("household context", () => {
    it("ignores household adjustments and shows none of the recipe page's household parts", () => {
      renderPage();

      // The fixture skips the chicken for one member; the standard portion still includes it.
      expect(ingredientRow("Chicken thighs").getByText("500 grams")).toBeInTheDocument();
      for (const text of [
        /Portion split/i,
        /Cooking for/i,
        /Add to log/i,
        /\bLove\b/,
        /Avoid/,
        /Family member/i,
        /^You$/,
      ]) {
        expect(screen.queryByText(text)).not.toBeInTheDocument();
      }
    });
  });
});
