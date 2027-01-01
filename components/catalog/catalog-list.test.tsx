import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CatalogList } from "./catalog-list";
import type { CatalogPageData } from "@/lib/db/catalog";

const { deleteItem, push } = vi.hoisted(() => ({ deleteItem: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/actions/shopping-item-actions", () => ({ deleteShoppingItemAction: deleteItem }));
vi.mock("@/components/ingredients/ingredient-row-actions", () => ({ IngredientRowActions: () => null }));
vi.mock("@/components/ingredient-icon", () => ({ IngredientIcon: () => null }));

const common = {
  descriptor: null, brand: null, icon: null, categoryId: "other", categoryName: "Other", categoryOrder: 1,
  calories: null, fats: null, carbs: null, proteins: null, defaultAmount: null, defaultUnit: null,
};
const data: CatalogPageData = {
  items: [
    { ...common, kind: "ingredient", id: "food", userId: null, name: "Apple", slug: "apple", calories: 20, fats: 1, carbs: 2, proteins: 3 },
    { ...common, kind: "shoppingItem", id: "soap", userId: "user", name: "Soap", slug: null, defaultAmount: 2, defaultUnit: "pieces" },
    { ...common, kind: "shoppingItem", id: "shared", userId: null, name: "Towel", slug: null },
  ],
  counts: { other: 5 },
  nextCursor: null,
};

describe("CatalogList", () => {
  it("groups both kinds with total counts and respects public delete permissions", () => {
    render(<CatalogList initialData={data} isAdmin={false} />);
    expect(screen.getByRole("heading", { name: "Other (5)" })).toBeTruthy();
    expect(screen.getByText("20 kcal")).toBeTruthy();
    expect(screen.queryByText("2 pieces")).toBeNull();
    expect(screen.getByRole("button", { name: "Delete Soap" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Delete Towel" })).toBeNull();
  });

  it("offers Clear filters only when filters are active", async () => {
    const empty: CatalogPageData = { items: [], counts: {}, nextCursor: null };
    const { unmount } = render(<CatalogList initialData={empty} isAdmin={false} q="zzz" />);
    expect(screen.getByText("No items match these filters")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(push).toHaveBeenCalledWith("/catalog");
    unmount();

    render(<CatalogList initialData={empty} isAdmin={false} />);
    expect(screen.getByText("No items yet")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
    expect(screen.getByRole("link", { name: "Create item" }).getAttribute("href")).toBe("/catalog/create");
  });

  it.each([
    { descriptor: "free range, large", brand: "local farm", description: "Free range, large · Local farm" },
    { descriptor: "Free range, large", brand: "Local farm", description: "Free range, large · Local farm" },
    { descriptor: "Free range, large", brand: null, description: "Free range, large" },
    { descriptor: null, brand: "Local farm", description: "Local farm" },
    { descriptor: "  Free range, large  ", brand: "  Local farm  ", description: "Free range, large · Local farm" },
    { descriptor: null, brand: null, description: null },
    { descriptor: "   ", brand: "", description: null },
  ])("separates the title from optional product details: $description", ({ descriptor, brand, description }) => {
    render(<CatalogList initialData={{ ...data, items: [{ ...data.items[0], descriptor, brand }] }} isAdmin={false} />);
    const title = screen.getByText("Apple", { exact: true });
    const row = title.closest("li");
    expect(row).not.toBeNull();
    expect(title).toHaveTextContent(/^Apple$/);
    if (!row) return;
    expect(within(row).getAllByRole("paragraph")).toHaveLength(description ? 2 : 1);
    if (description) expect(within(row).getByText(description, { exact: true })).toBeTruthy();
  });

  it("confirms deletion and updates the section count", async () => {
    deleteItem.mockResolvedValue({ type: "success" });
    render(<CatalogList initialData={data} isAdmin={false} />);
    await userEvent.click(screen.getByRole("button", { name: "Delete Soap" }));
    const dialog = screen.getByRole("alertdialog");
    expect(within(dialog).getByText(/Existing grocery lists keep it/)).toBeTruthy();
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    expect(deleteItem).toHaveBeenCalledWith({ shoppingItemId: "soap" });
    expect(await screen.findByRole("heading", { name: "Other (4)" })).toBeTruthy();
    expect(screen.queryByText("Soap")).toBeNull();
  });

  it("keeps the deletion count when an earlier page request completes", async () => {
    let intersect: IntersectionObserverCallback = () => {};
    let resolveFetch: (value: { ok: boolean; json: () => Promise<CatalogPageData> }) => void = () => {};
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback: IntersectionObserverCallback) { intersect = callback; }
      observe() {}
      disconnect() {}
    });
    vi.stubGlobal("fetch", vi.fn(() => new Promise((resolve) => { resolveFetch = resolve; })));
    deleteItem.mockResolvedValue({ type: "success" });
    try {
      render(<CatalogList initialData={{ ...data, nextCursor: { categoryOrder: 1, categoryId: "other", name: "Towel", kind: "shoppingItem", id: "shared" } }} isAdmin={false} />);
      act(() => intersect([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
      await userEvent.click(screen.getByRole("button", { name: "Delete Soap" }));
      await userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete" }));
      expect(await screen.findByRole("heading", { name: "Other (4)" })).toBeTruthy();
      await act(async () => resolveFetch({ ok: true, json: async () => ({ ...data, items: [], nextCursor: null }) }));
      expect(screen.getByRole("heading", { name: "Other (4)" })).toBeTruthy();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
