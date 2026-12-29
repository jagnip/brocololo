import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LogMealPicker } from "./log-meal-picker";
import type { LogMealSelectorOption } from "@/lib/log/meal-selector-options";

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (!globalThis.ResizeObserver) globalThis.ResizeObserver = ResizeObserverMock;
if (!HTMLElement.prototype.scrollIntoView) HTMLElement.prototype.scrollIntoView = () => {};

const options: LogMealSelectorOption[] = [
  { id: "recipe:1", name: "Pancakes", kind: "repository", initialRows: [] },
  { id: "idea:1", name: "Planned meal", kind: "plan-idea", initialRows: [] },
];

describe("LogMealPicker", () => {
  it("focuses search and lists a custom meal before recipes", () => {
    render(<LogMealPicker label="Lunch" recipeOptions={options} onPickRecipe={vi.fn()} onNewCustomMeal={vi.fn()} />);

    expect(screen.getByPlaceholderText("Search recipes or name a meal")).toHaveFocus();
    const items = within(screen.getByRole("listbox")).getAllByRole("option");
    expect(items[0]).toHaveTextContent("New custom meal (Custom lunch)");
    expect(items[1]).toHaveTextContent("Pancakes");
    expect(screen.queryByText("Planned meal")).not.toBeInTheDocument();
  });

  it("filters recipes and uses the trimmed search as the custom name", async () => {
    const user = userEvent.setup();
    const onNewCustomMeal = vi.fn();
    render(<LogMealPicker label="Lunch" recipeOptions={options} onPickRecipe={vi.fn()} onNewCustomMeal={onNewCustomMeal} />);

    await user.type(screen.getByPlaceholderText("Search recipes or name a meal"), "Pho");
    expect(screen.getByRole("status")).toHaveTextContent("No recipe found.");
    await user.click(screen.getByText('New custom meal "Pho"'));
    expect(onNewCustomMeal).toHaveBeenCalledWith("Pho");
  });

  it("returns the selected recipe", async () => {
    const user = userEvent.setup();
    const onPickRecipe = vi.fn();
    render(<LogMealPicker label="Breakfast" recipeOptions={options} onPickRecipe={onPickRecipe} onNewCustomMeal={vi.fn()} />);

    await user.click(screen.getByText("Pancakes"));
    expect(onPickRecipe).toHaveBeenCalledWith(options[0]);
  });
});
