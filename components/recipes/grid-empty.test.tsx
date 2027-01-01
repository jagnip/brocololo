import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RecipeGridEmpty } from "./grid-empty";

describe("RecipeGridEmpty", () => {
  it("offers Create recipe on first use", () => {
    render(<RecipeGridEmpty />);
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.getByText("No recipes yet")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Create recipe" }).getAttribute("href")).toBe(
      "/recipes/create",
    );
  });

  it("explains archived recipes without an action", () => {
    render(<RecipeGridEmpty archived />);
    expect(screen.getByText("No archived recipes")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("offers Clear filters when filters excluded everything", () => {
    render(<RecipeGridEmpty hasFilters />);
    expect(screen.getByText("No recipes match these filters")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Clear filters" }).getAttribute("href")).toBe("/recipes");
  });

  it("keeps the archived view when clearing archived filters", () => {
    render(<RecipeGridEmpty archived hasFilters />);
    expect(screen.getByText("No archived recipes match these filters")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Clear filters" }).getAttribute("href")).toBe(
      "/recipes?view=archived",
    );
  });

  it("calls onClearFilters instead of linking when provided", () => {
    render(<RecipeGridEmpty hasFilters onClearFilters={() => {}} />);
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeTruthy();
  });
});
