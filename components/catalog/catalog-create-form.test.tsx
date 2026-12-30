import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { createIngredientAction } from "@/actions/ingredient-actions";
import { createShoppingItemAction } from "@/actions/shopping-item-actions";
import { CatalogCreateForm } from "./catalog-create-form";

vi.mock("@/actions/ingredient-actions", () => ({ createIngredientAction: vi.fn() }));
vi.mock("@/actions/shopping-item-actions", () => ({ createShoppingItemAction: vi.fn() }));
vi.mock("@/components/topbar-config", () => ({ TopbarConfigController: () => null }));
vi.mock("@/components/ingredients/form/icon-picker", () => ({ IconPicker: () => null }));
vi.mock("@/components/ingredients/form/create-unit-dialog", () => ({ CreateUnitDialog: () => null }));
vi.mock("@/components/ingredients/form/rename-unit-dialog", () => ({ RenameUnitDialog: () => null }));
vi.mock("@/components/ui/searchable-select", () => ({
  SearchableSelect: ({ options, value, onValueChange }: { options: { value: string; label: string }[]; value: string | null; onValueChange: (value: string) => void }) => (
    <select aria-label="Category" value={value ?? ""} onChange={(event) => onValueChange(event.target.value)}><option value="">Choose</option>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
  ),
}));

function renderForm(isAdmin = false) {
  return render(<CatalogCreateForm categories={[
    { id: "food", name: "Food", applicability: ["INGREDIENT"] },
    { id: "home", name: "Home", applicability: ["SHOPPING_ITEM"] },
    { id: "other", name: "Other", applicability: ["INGREDIENT", "SHOPPING_ITEM"] },
  ]} units={[{ id: "g", name: "g", namePlural: null }]} gramsUnitId="g" iconOptions={[]} isAdmin={isAdmin} />);
}

describe("CatalogCreateForm", () => {
  it("offers visibility to admins", () => {
    renderForm(true);
    expect(screen.getByRole("radio", { name: "Public" })).toHaveAttribute("aria-checked", "true");
  });
  it("retains type-specific values and sends only the selected shopping fields", async () => {
    const { container } = renderForm();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Name"), "Soap");
    await user.selectOptions(screen.getByLabelText("Category"), "food");
    await user.type(screen.getByLabelText("Calories"), "123");
    await user.selectOptions(screen.getByLabelText("Category"), "home");
    await user.type(screen.getByLabelText("Default amount (optional)"), "2");
    await user.selectOptions(screen.getByLabelText("Category"), "food");
    expect(screen.getByLabelText("Calories")).toHaveValue(123);
    await user.selectOptions(screen.getByLabelText("Category"), "home");
    expect(screen.getByLabelText("Default amount (optional)")).toHaveValue(2);
    fireEvent.submit(container.querySelector("form")!);
    await waitFor(() => expect(createShoppingItemAction).toHaveBeenCalledWith(expect.objectContaining({ name: "Soap", defaultAmount: "2", visibility: "private" })));
    expect(createShoppingItemAction).toHaveBeenCalledWith(expect.not.objectContaining({ calories: expect.anything() }));
  });

  it("requires an explicit type for Other and sends ingredient nutrition", async () => {
    const { container } = renderForm();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Name"), "Oats");
    await user.selectOptions(screen.getByLabelText("Category"), "other");
    fireEvent.submit(container.querySelector("form")!);
    expect(await screen.findByText("Choose an item type.")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Ingredient" }));
    for (const label of ["Calories", "Fats", "Carbs", "Proteins"]) await user.type(screen.getByLabelText(label), "1");
    fireEvent.submit(container.querySelector("form")!);
    await waitFor(() => expect(createIngredientAction).toHaveBeenCalledWith(expect.objectContaining({ name: "Oats", calories: "1", defaultUnitId: "g", visibility: "private" })));
  });
});
