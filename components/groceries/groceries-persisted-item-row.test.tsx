import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GroceriesPersistedItemRow } from "./groceries-persisted-item-row";

const { save, shareSave, errorToast } = vi.hoisted(() => ({
  save: vi.fn(),
  shareSave: vi.fn(),
  errorToast: vi.fn(),
}));

vi.mock("@/actions/shopping-list-actions", () => ({ setShoppingListItemPurchasedAction: save }));
vi.mock("@/actions/shopping-list-share-actions", () => ({ setShoppingListItemPurchasedByShareAction: shareSave }));
vi.mock("@/components/context/topbar-context", () => ({ useReportSaving: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: errorToast } }));

const row = {
  id: "salmon",
  displayLabel: "Salmon",
  amount: 4.5,
  purchased: false,
  additionalInfo: null,
  substitutionsAllowed: false,
  substitutionNote: null,
  unit: null,
  groceryIngredient: { ingredient: { name: "Salmon", descriptor: null, brand: null, icon: null, supermarketUrl: "https://example.com/salmon" } },
  shoppingItem: null,
  recipeAttribution: "Miso salmon, Salmon rice bowls",
};

beforeEach(() => {
  vi.clearAllMocks();
  save.mockResolvedValue({ type: "success" });
  shareSave.mockResolvedValue({ type: "success" });
});

describe("GroceriesPersistedItemRow", () => {
  it.each([
    { label: "Basil (fresh)", descriptor: "fresh", brand: null, details: "Fresh" },
    { label: "Basil (Local farm)", descriptor: null, brand: "Local farm", details: "Local farm" },
    { label: "Basil (fresh) (Local farm)", descriptor: "fresh", brand: "Local farm", details: "Fresh · Local farm" },
  ])("shows name separately from $details", ({ label, descriptor, brand, details }) => {
    render(<GroceriesPersistedItemRow row={{
      ...row,
      displayLabel: label,
      groceryIngredient: { ingredient: { ...row.groceryIngredient.ingredient, name: "Basil", descriptor, brand } },
    }} showCompleted onPurchasedChange={vi.fn()} />);
    expect(screen.getByText("Basil", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText(details, { exact: true })).toBeInTheDocument();
    expect(screen.queryByText(label, { exact: true })).not.toBeInTheDocument();
  });

  it("shows shopping-item details under its title", () => {
    render(<GroceriesPersistedItemRow row={{
      ...row,
      displayLabel: "Soap (sensitive) (Dove)",
      groceryIngredient: null,
      shoppingItem: { name: "Soap", descriptor: "sensitive", brand: "Dove" },
    }} showCompleted onPurchasedChange={vi.fn()} />);
    expect(screen.getByText("Soap", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("Sensitive · Dove", { exact: true })).toBeInTheDocument();
  });

  it("preserves custom grocery titles without rewriting the stored label", () => {
    render(<GroceriesPersistedItemRow row={{
      ...row,
      displayLabel: "Basil for tonight's pesto",
      groceryIngredient: { ingredient: { ...row.groceryIngredient.ingredient, name: "Basil", descriptor: "fresh", brand: null } },
    }} showCompleted onPurchasedChange={vi.fn()} />);
    expect(screen.getByText("Basil for tonight's pesto", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("Fresh", { exact: true })).toBeInTheDocument();
  });

  it("toggles bought from the name or amount but not recipe attribution", async () => {
    const onPurchasedChange = vi.fn();
    render(<GroceriesPersistedItemRow row={row} showCompleted onPurchasedChange={onPurchasedChange} />);
    await userEvent.click(screen.getByText("Salmon", { selector: "span" }));
    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(save).toHaveBeenCalledExactlyOnceWith({ itemId: "salmon", purchased: true });
    await userEvent.click(screen.getByText("Miso salmon"));
    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(save).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByText("4.5"));
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(onPurchasedChange.mock.calls).toEqual([["salmon", true], ["salmon", false]]);
  });

  it("supports keyboard completion without nesting the supermarket link in the toggle", async () => {
    render(<GroceriesPersistedItemRow row={row} showCompleted onPurchasedChange={vi.fn()} />);
    const checkbox = screen.getByRole("checkbox", { name: "Mark Salmon as bought" });
    checkbox.focus();
    await userEvent.keyboard(" ");
    expect(checkbox).toBeChecked();
    const link = screen.getByRole("link", { name: "Open Salmon in supermarket" });
    expect(link).toHaveAttribute("href", "https://example.com/salmon");
    expect(link).toHaveAttribute("data-variant", "outline");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.closest("label")).toBeNull();
    await userEvent.click(link);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("saves shared-list completion through the share action", async () => {
    render(<GroceriesPersistedItemRow row={row} shareToken="share-token" showCompleted onPurchasedChange={vi.fn()} />);
    await userEvent.click(screen.getByRole("checkbox"));
    expect(shareSave).toHaveBeenCalledExactlyOnceWith({ token: "share-token", itemId: "salmon", purchased: true });
    expect(save).not.toHaveBeenCalled();
  });

  it("rolls back completion when saving fails", async () => {
    save.mockResolvedValue({ type: "error", message: "Could not save" });
    const onPurchasedChange = vi.fn();
    render(<GroceriesPersistedItemRow row={row} showCompleted onPurchasedChange={onPurchasedChange} />);
    await userEvent.click(screen.getByRole("checkbox"));
    await waitFor(() => expect(screen.getByRole("checkbox")).not.toBeChecked());
    expect(onPurchasedChange.mock.calls).toEqual([["salmon", true], ["salmon", false]]);
    expect(errorToast).toHaveBeenCalledWith("Could not save");
  });
});
