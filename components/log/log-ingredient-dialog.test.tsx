import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { LogIngredientDialog } from "./log-ingredient-dialog";
import { createMockIngredient } from "@/lib/tests/test-helpers";
import { updateIngredientInlineAction } from "@/actions/ingredient-actions";
import { toast } from "sonner";

vi.mock("@/actions/ingredient-actions", () => ({ createIngredientInlineAction: vi.fn(), updateIngredientInlineAction: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const originalScrollTo = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollTo");
const scrollTo = vi.fn();

beforeAll(() => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  HTMLElement.prototype.scrollIntoView = () => {};
  Object.defineProperty(HTMLElement.prototype, "scrollTo", { configurable: true, writable: true, value: scrollTo });
});

afterAll(() => {
  if (originalScrollTo) Object.defineProperty(HTMLElement.prototype, "scrollTo", originalScrollTo);
  else Reflect.deleteProperty(HTMLElement.prototype, "scrollTo");
});

describe("LogIngredientDialog", () => {
  it("guards catalog edits until the update settles and allows retry after an error", async () => {
    const user = userEvent.setup();
    const ingredient = createMockIngredient({ name: "Oats" });
    const onClose = vi.fn();
    const onCatalogUpdated = vi.fn();
    let finish!: (result: { type: "error"; message: string }) => void;
    vi.mocked(updateIngredientInlineAction).mockReset().mockReturnValueOnce(new Promise((resolve) => { finish = resolve; })).mockResolvedValueOnce({ type: "success", ingredient });
    render(<LogIngredientDialog target={{ mode: "catalog-edit", ingredient }} deps={{ categories: [{ id: "category-1", name: "Meat" }], units: [{ id: "unit-grams", name: "g", namePlural: null }], gramsUnitId: "unit-grams", iconOptions: [] }} onClose={onClose} onSubmitCatalog={vi.fn()} onSubmitLogOnly={vi.fn()} onCatalogUpdated={onCatalogUpdated} />);
    const submit = screen.getByRole("button", { name: "Update ingredient" });
    await user.click(submit);
    await waitFor(() => expect(updateIngredientInlineAction).toHaveBeenCalledTimes(1));
    expect(submit).toBeDisabled();
    const catalogForm = document.getElementById("log-catalog-ingredient-form");
    if (!catalogForm) throw new Error("Catalog form not found");
    fireEvent.submit(catalogForm);
    await user.click(submit);
    expect(updateIngredientInlineAction).toHaveBeenCalledTimes(1);
    expect(onCatalogUpdated).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => finish({ type: "error", message: "Update failed" }));
    await waitFor(() => expect(submit).toBeEnabled());
    expect(toast.error).toHaveBeenCalledWith("Update failed");
    expect(onClose).not.toHaveBeenCalled();
    await user.click(submit);
    await waitFor(() => expect(onCatalogUpdated).toHaveBeenCalledWith(ingredient));
    expect(updateIngredientInlineAction).toHaveBeenCalledTimes(2);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
  it("carries name and nutrition into Catalog and retains both forms across toggles", async () => {
    const user = userEvent.setup();
    render(<LogIngredientDialog target={{ mode: "create", initialName: "Pho" }} deps={{ categories: [], units: [{ id: "g", name: "g", namePlural: null }], gramsUnitId: "g", iconOptions: [] }} onClose={vi.fn()} onSubmitCatalog={vi.fn()} onSubmitLogOnly={vi.fn()} onCatalogUpdated={vi.fn()} />);
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ top: 16, behavior: "auto" }));
    const checkbox = screen.getByRole("checkbox", { name: /Save to Catalog/ });
    for (const [name, value] of [["Calories", "120"], ["Fats", "2"], ["Carbs", "17"], ["Proteins", "5"]]) {
      await user.type(screen.getByRole("spinbutton", { name }), value);
    }
    await user.click(checkbox);
    expect(screen.getByRole("textbox", { name: /Name/ })).toHaveValue("Pho");
    expect(screen.getByRole("spinbutton", { name: "Calories" })).toHaveValue(120);
    expect(screen.getByRole("spinbutton", { name: "Fats" })).toHaveValue(2);
    expect(screen.getByRole("spinbutton", { name: "Carbs" })).toHaveValue(17);
    expect(screen.getByRole("spinbutton", { name: "Proteins" })).toHaveValue(5);
    await user.clear(screen.getByRole("spinbutton", { name: "Calories" }));
    await user.type(screen.getByRole("spinbutton", { name: "Calories" }), "130");
    await user.click(checkbox);
    expect(screen.getByRole("spinbutton", { name: "Calories" })).toHaveValue(120);
    await user.click(checkbox);
    expect(screen.getByRole("spinbutton", { name: "Calories" })).toHaveValue(130);
  });
  it("edits a loaded Catalog ingredient in a viewport-capped dialog", () => {
    const ingredient = createMockIngredient({ name: "Oats", calories: 123, brand: "Mill" });
    render(<LogIngredientDialog target={{ mode: "catalog-edit", ingredient }} deps={{ categories: [], units: [{ id: "g", name: "g", namePlural: null }], gramsUnitId: "g", iconOptions: [] }} maxHeight={400} onClose={vi.fn()} onSubmitCatalog={vi.fn()} onSubmitLogOnly={vi.fn()} onCatalogUpdated={vi.fn()} />);
    expect(screen.getByRole("dialog")).toHaveStyle({ maxHeight: "384px" });
    expect(screen.queryByRole("checkbox", { name: /Save to Catalog/ })).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /Name/ })).toHaveValue("Oats");
    expect(screen.getByRole("textbox", { name: /Brand/ })).toHaveValue("Mill");
    expect(screen.getByRole("spinbutton", { name: "Calories" })).toHaveValue(123);
    expect(screen.getByRole("button", { name: "Update ingredient" })).toHaveAttribute("form", "log-catalog-ingredient-form");
  });
  it("does not autofocus a Catalog edit on touch", () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({ matches: query === "(pointer: coarse)", addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const ingredient = createMockIngredient({ name: "Oats" });
    render(<LogIngredientDialog target={{ mode: "catalog-edit", ingredient }} deps={{ categories: [], units: [{ id: "g", name: "g", namePlural: null }], gramsUnitId: "g", iconOptions: [] }} onClose={vi.fn()} onSubmitCatalog={vi.fn()} onSubmitLogOnly={vi.fn()} onCatalogUpdated={vi.fn()} />);
    expect(screen.getByRole("textbox", { name: /Name/ })).not.toHaveFocus();
    window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  });
});
