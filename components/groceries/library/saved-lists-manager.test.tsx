import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SavedListsManager } from "./saved-lists-manager";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/components/topbar-config", () => ({ TopbarConfigController: () => null }));
vi.mock("@/actions/ingredient-list-actions", () => ({ createIngredientListAction: vi.fn() }));

describe("SavedListsManager", () => {
  it("shows a first-use empty state", () => {
    render(<SavedListsManager lists={[]} />);
    expect(screen.getByText("No saved lists")).toBeInTheDocument();
  });

  it("filters list names and distinguishes no matches", () => {
    render(<SavedListsManager lists={[{ id: "one", userId: "user", name: "Café", createdAt: new Date(), updatedAt: new Date(), items: [] }]} />);
    expect(screen.getByRole("link", { name: /Café/ })).toHaveAttribute("href", "/saved-lists/one");
    fireEvent.change(screen.getByRole("searchbox", { name: "Search list names" }), { target: { value: "cafe" } });
    expect(screen.getByRole("link", { name: /Café/ })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search list names" }), { target: { value: "missing" } });
    expect(screen.getByText("No lists match your search")).toBeInTheDocument();
  });
});
