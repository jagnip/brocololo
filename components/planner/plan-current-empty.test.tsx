import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PlanCurrentEmpty } from "./plan-current-empty";

vi.mock("@/components/planner/plan-current-empty-topbar", () => ({
  PlanCurrentEmptyTopbar: () => null,
}));

describe("PlanCurrentEmpty", () => {
  it("offers Create plan on Meal plan", () => {
    render(<PlanCurrentEmpty emptyBreadcrumbContext="meal-plan" />);
    expect(screen.getByRole("status")).toHaveTextContent("No meal plans yet");
    expect(screen.getByRole("link", { name: "Create plan" })).toHaveAttribute("href", "/plan/create");
  });

  it("explains that grocery lists come from a plan on Groceries", () => {
    render(<PlanCurrentEmpty emptyBreadcrumbContext="groceries" />);
    expect(screen.getByRole("status")).toHaveTextContent("No grocery lists yet");
    expect(screen.getByRole("status")).toHaveTextContent("Grocery lists are generated from a meal plan. Create a plan first.");
    expect(screen.getByRole("link", { name: "Create plan" })).toHaveAttribute("href", "/plan/create");
  });
});
