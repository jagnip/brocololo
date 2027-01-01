import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PlanSlotRecipePicker } from "./plan-slot-recipe-picker";
import type { RecipeType } from "@/types/recipe";

vi.mock("@/components/recipes/recipe-card-body", () => ({
  RecipeCardBody: ({ recipe }: { recipe: RecipeType }) => <span>{recipe.name}</span>,
}));

Element.prototype.scrollTo = () => {};

const recipe = (id: string, name: string) =>
  ({ id, name, categories: [], handsOnTime: 10 }) as unknown as RecipeType;

describe("PlanSlotRecipePicker empty states", () => {
  it("says no recipes match (not first use) when a search returns nothing, and Clear filters restores results", async () => {
    render(
      <PlanSlotRecipePicker
        recipes={[recipe("1", "Lasagna")]}
        selectedRecipeId={null}
        onSelectRecipe={() => {}}
      />,
    );
    await userEvent.type(screen.getByRole("searchbox", { name: "Search recipes" }), "zzz");
    expect(screen.getByText("No recipes match your search")).toBeTruthy();
    expect(screen.queryByText("No recipes yet")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByRole("button", { name: "Select Lasagna" })).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows first use without Clear filters when there are no recipes at all", () => {
    render(<PlanSlotRecipePicker recipes={[]} selectedRecipeId={null} onSelectRecipe={() => {}} />);
    expect(screen.getByText("No recipes yet")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });
});
