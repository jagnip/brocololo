import { describe, expect, it, vi } from "vitest";
import CatalogPage from "./page";
import ShoppingItemsPage from "./shopping-items/page";
import IngredientCreatePage from "./ingredients/create/page";
import ShoppingItemCreatePage from "./shopping-items/create/page";

const { redirect, requireUser } = vi.hoisted(() => ({
  redirect: vi.fn((path: string): never => { throw new Error(`redirect:${path}`); }),
  requireUser: vi.fn(),
}));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/lib/auth/session", () => ({ requireUser }));
vi.mock("@/lib/db/catalog", () => ({ getCatalogPage: vi.fn() }));
vi.mock("@/lib/db/ingredients", () => ({ getGroceryCategories: vi.fn() }));

describe("legacy catalog routes", () => {
  it("redirects the old shopping view before loading catalog data", async () => {
    await expect(CatalogPage({ searchParams: Promise.resolve({ view: "shopping-items" }) })).rejects.toThrow("redirect:/catalog");
    expect(requireUser).not.toHaveBeenCalled();
  });

  it("redirects the old shopping list and both create addresses", () => {
    expect(() => ShoppingItemsPage()).toThrow("redirect:/catalog");
    expect(() => IngredientCreatePage()).toThrow("redirect:/catalog/create");
    expect(() => ShoppingItemCreatePage()).toThrow("redirect:/catalog/create");
  });
});
