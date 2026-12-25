import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CatalogTabs } from "./catalog-tabs";

const { push, navigation } = vi.hoisted(() => ({
  push: vi.fn(),
  navigation: { query: "" },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/catalog",
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(navigation.query),
}));

describe("CatalogTabs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigation.query = "";
  });

  it("clears the shopping category and pagination when switching to ingredients", async () => {
    navigation.query = "view=shopping-items&category=kitchen-and-cleaning&page=2";
    render(<CatalogTabs />);

    await userEvent.click(screen.getByRole("tab", { name: "Ingredients" }));

    expect(push).toHaveBeenCalledWith("/catalog");
  });

  it("clears the ingredient category and pagination when switching to shopping items", async () => {
    navigation.query = "category=veg&page=3";
    render(<CatalogTabs />);

    await userEvent.click(screen.getByRole("tab", { name: "Shopping items" }));

    expect(push).toHaveBeenCalledWith("/catalog?view=shopping-items");
  });

  it("preserves text search while resetting the category", async () => {
    navigation.query = "view=shopping-items&category=personal-care-and-health&q=soap";
    render(<CatalogTabs />);

    await userEvent.click(screen.getByRole("tab", { name: "Ingredients" }));

    expect(push).toHaveBeenCalledWith("/catalog?q=soap");
  });
});
