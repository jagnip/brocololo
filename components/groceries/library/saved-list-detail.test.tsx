import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ComponentProps, ReactNode } from "react";
import { SavedListDetail } from "./saved-list-detail";

const mocks = vi.hoisted(() => ({ add: vi.fn(), remove: vi.fn(), refresh: vi.fn(), error: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh, push: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { error: mocks.error } }));
vi.mock("@/actions/ingredient-list-actions", () => ({ addIngredientToListAction: mocks.add, removeIngredientFromListAction: mocks.remove, addShoppingItemToListAction: vi.fn(), removeShoppingItemFromListAction: vi.fn(), deleteIngredientListAction: vi.fn(), renameIngredientListAction: vi.fn() }));
vi.mock("@/components/context/topbar-context", () => ({ useReportSaving: vi.fn() }));
vi.mock("@/components/topbar-config", () => ({ TopbarConfigController: ({ config }: { config: { actions: { label: string; onClick: () => void }[] } }) => <button onClick={config.actions[0].onClick}>{config.actions[0].label}</button> }));
vi.mock("@/components/task-panel", () => ({
  TaskPanel: ({ open, children, footer }: { open: boolean; children: ReactNode; footer: ReactNode }) => open ? <div role="dialog" aria-label="Browse items">{children}{footer}</div> : null,
  TaskPanelSection: ({ children }: { children: ReactNode }) => <section>{children}</section>,
}));

type Props = ComponentProps<typeof SavedListDetail>;
const list = { id: "list", name: "Weekly", items: [{ ingredientId: "orphan", shoppingItemId: null, ingredient: { id: "orphan", name: "Orphan", icon: null, categoryId: null }, shoppingItem: null }] } as Props["list"];
const ingredients = [{ id: "apple", name: "Apple", icon: null, categoryId: "produce" }] as Props["ingredients"];
const categories = [{ id: "produce", name: "Produce" }] as Props["categories"];

beforeEach(() => vi.clearAllMocks());

describe("SavedListDetail", () => {
  it.each([
    { kind: "ingredient", retained: false },
    { kind: "shopping-item", retained: false },
    { kind: "ingredient", retained: true },
    { kind: "shopping-item", retained: true },
  ])("shows descriptor and brand in saved and browse cards for $kind (retained: $retained)", ({ kind, retained }) => {
    const source = { id: "item", name: "Item", descriptor: "  Product details  ", brand: "  Brand  ", icon: null, categoryId: "produce" };
    const savedList = {
      ...list,
      items: [{
        ingredientId: kind === "ingredient" ? source.id : null,
        shoppingItemId: kind === "shopping-item" ? source.id : null,
        ingredient: kind === "ingredient" ? { ...source, descriptor: "Retained details", brand: "Retained brand" } : null,
        shoppingItem: kind === "shopping-item" ? { ...source, descriptor: "Retained details", brand: "Retained brand" } : null,
      }],
    } as Props["list"];
    render(<SavedListDetail
      list={savedList}
      ingredients={(!retained && kind === "ingredient" ? [source] : []) as Props["ingredients"]}
      shoppingItems={(!retained && kind === "shopping-item" ? [source] : []) as Props["shoppingItems"]}
      categories={categories}
    />);
    const description = retained ? "Retained details · Retained brand" : "Product details · Brand";
    const savedRow = screen.getByRole("listitem");
    expect(within(savedRow).getByText("Item", { exact: true }).tagName).toBe("P");
    expect(within(savedRow).getByText(description).tagName).toBe("P");
    expect(within(savedRow).getByRole("button", { name: "Remove Item from list" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Add items" }));
    const panel = within(screen.getByRole("dialog", { name: "Browse items" }));
    const browseCard = panel.getByRole("button", { name: "Remove Item from list" });
    expect(browseCard).toHaveAttribute("aria-pressed", "true");
    expect(within(browseCard).getByText("Item", { exact: true }).tagName).toBe("SPAN");
    expect(within(browseCard).getByText(description).tagName).toBe("SPAN");
  });

  it.each([
    { descriptor: "fresh", brand: "local farm", description: "Fresh · Local farm" },
    { descriptor: "  Details  ", brand: null, description: "Details" },
    { descriptor: "  ", brand: "  Brand  ", description: "Brand" },
    { descriptor: null, brand: null, description: null },
    { descriptor: "  ", brand: "\t", description: null },
  ])("formats optional details in saved and browse cards: $descriptor / $brand", ({ descriptor, brand, description }) => {
    const savedList = {
      ...list,
      items: [{ ...list.items[0], ingredient: { ...list.items[0].ingredient, descriptor, brand } }],
    } as Props["list"];
    render(<SavedListDetail list={savedList} ingredients={ingredients} shoppingItems={[]} categories={categories} />);
    const savedRow = screen.getByRole("listitem");
    if (description) expect(within(savedRow).getByText(description)).toBeInTheDocument();
    expect(savedRow.querySelectorAll("p")).toHaveLength(description ? 2 : 1);

    fireEvent.click(screen.getByRole("button", { name: "Add items" }));
    const panel = within(screen.getByRole("dialog", { name: "Browse items" }));
    const browseCard = panel.getByRole("button", { name: "Remove Orphan from list" });
    const title = within(browseCard).getByText("Orphan", { exact: true });
    if (description) expect(within(browseCard).getByText(description)).toBeInTheDocument();
    expect(title.parentElement?.children).toHaveLength(description ? 2 : 1);
  });

  it("shows and filters saved items without a category even when absent from the catalog", () => {
    render(<SavedListDetail list={list} ingredients={ingredients} shoppingItems={[]} categories={categories} />);
    expect(screen.getByRole("heading", { name: "Uncategorized (1)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Orphan from list" })).toBeEnabled();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search items" }), { target: { value: "missing" } });
    expect(screen.getByRole("status")).toHaveTextContent("No items match these filters");
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByText("Orphan")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search items" }), { target: { value: "missing" } });
    fireEvent.change(screen.getByRole("searchbox", { name: "Search items" }), { target: { value: "orphan" } });
    expect(screen.getByText("Orphan")).toBeInTheDocument();
  });

  it("optimistically adds a browse item and refreshes after success", async () => {
    let resolve!: (value: { type: "success" }) => void;
    mocks.add.mockReturnValue(new Promise((done) => { resolve = done; }));
    render(<SavedListDetail list={list} ingredients={ingredients} shoppingItems={[]} categories={categories} />);
    fireEvent.click(screen.getByRole("button", { name: "Add items" }));
    const panel = within(screen.getByRole("dialog", { name: "Browse items" }));
    fireEvent.click(panel.getByRole("button", { name: "Add Apple to list" }));
    expect(panel.getByRole("button", { name: "Remove Apple from list" })).toBeDisabled();
    expect(panel.getByText("2 in this list")).toBeInTheDocument();
    expect(mocks.add).toHaveBeenCalledWith({ listId: "list", ingredientId: "apple" });
    resolve({ type: "success" });
    await waitFor(() => expect(mocks.refresh).toHaveBeenCalled());
    expect(panel.getByRole("button", { name: "Remove Apple from list" })).toBeEnabled();
  });

  it("rolls back a failed browse removal", async () => {
    mocks.remove.mockResolvedValue({ type: "error", message: "Update failed" });
    render(<SavedListDetail list={list} ingredients={ingredients} shoppingItems={[]} categories={categories} />);
    fireEvent.click(screen.getByRole("button", { name: "Add items" }));
    const panel = within(screen.getByRole("dialog", { name: "Browse items" }));
    fireEvent.click(panel.getByRole("button", { name: "Remove Orphan from list" }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith("Update failed"));
    expect(panel.getByRole("button", { name: "Remove Orphan from list" })).toHaveAttribute("aria-pressed", "true");
    expect(panel.getByText("1 in this list")).toBeInTheDocument();
    expect(mocks.remove).toHaveBeenCalledWith({ listId: "list", ingredientId: "orphan" });
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("reflects refreshed items and switches lists without carrying selection over", () => {
    const props = { ingredients, shoppingItems: [], categories };
    const { rerender } = render(<SavedListDetail {...props} list={list} />);
    const emptyList = { ...list, items: [] };
    rerender(<SavedListDetail {...props} list={emptyList} />);
    expect(screen.getByRole("status")).toHaveTextContent("No items in this list");
    rerender(<SavedListDetail {...props} list={list} />);
    expect(screen.getByRole("button", { name: "Remove Orphan from list" })).toBeInTheDocument();
    rerender(<SavedListDetail {...props} list={{ ...emptyList, id: "other" }} />);
    expect(screen.getByRole("status")).toHaveTextContent("No items in this list");
  });

  it("preserves pending changes across refreshed props and rolls back to the latest props", async () => {
    let resolve!: (value: { type: "error"; message: string }) => void;
    mocks.remove.mockReturnValue(new Promise((done) => { resolve = done; }));
    const props = { ingredients, shoppingItems: [], categories };
    const { rerender } = render(<SavedListDetail {...props} list={list} />);
    fireEvent.click(screen.getByRole("button", { name: "Add items" }));
    const panel = within(screen.getByRole("dialog", { name: "Browse items" }));
    fireEvent.click(panel.getByRole("button", { name: "Remove Orphan from list" }));
    rerender(<SavedListDetail {...props} list={{ ...list, items: [...list.items] }} />);
    expect(panel.getByRole("button", { name: "Add Orphan to list" })).toBeDisabled();
    resolve({ type: "error", message: "Update failed" });
    await waitFor(() => expect(panel.getByRole("button", { name: "Remove Orphan from list" })).toBeEnabled());
  });

  it("keeps a successful optimistic change until refreshed props arrive", async () => {
    mocks.add.mockResolvedValue({ type: "success" });
    const props = { ingredients, shoppingItems: [], categories };
    const { rerender } = render(<SavedListDetail {...props} list={list} />);
    fireEvent.click(screen.getByRole("button", { name: "Add items" }));
    const panel = within(screen.getByRole("dialog", { name: "Browse items" }));
    fireEvent.click(panel.getByRole("button", { name: "Add Apple to list" }));
    await waitFor(() => expect(panel.getByRole("button", { name: "Remove Apple from list" })).toBeEnabled());
    rerender(<SavedListDetail {...props} list={{ ...list, items: [...list.items] }} />);
    expect(panel.getByRole("button", { name: "Remove Apple from list" })).toBeEnabled();
    rerender(<SavedListDetail {...props} list={{ ...list, items: [...list.items, { ingredientId: "apple", shoppingItemId: null, ingredient: { id: "apple", name: "Apple", icon: null, categoryId: "produce" }, shoppingItem: null } as Props["list"]["items"][number]] }} />);
    expect(panel.getByRole("button", { name: "Remove Apple from list" })).toBeEnabled();
  });

  it("restores the previous successful toggle when a subsequent toggle fails", async () => {
    mocks.add.mockResolvedValue({ type: "success" });
    mocks.remove.mockResolvedValue({ type: "error", message: "Update failed" });
    render(<SavedListDetail list={list} ingredients={ingredients} shoppingItems={[]} categories={categories} />);
    fireEvent.click(screen.getByRole("button", { name: "Add items" }));
    const panel = within(screen.getByRole("dialog", { name: "Browse items" }));
    fireEvent.click(panel.getByRole("button", { name: "Add Apple to list" }));
    await waitFor(() => expect(panel.getByRole("button", { name: "Remove Apple from list" })).toBeEnabled());
    fireEvent.click(panel.getByRole("button", { name: "Remove Apple from list" }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith("Update failed"));
    expect(panel.getByRole("button", { name: "Remove Apple from list" })).toBeEnabled();
    expect(panel.getByText("2 in this list")).toBeInTheDocument();
  });
});
