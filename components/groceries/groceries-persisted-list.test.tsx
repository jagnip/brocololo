import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GroceriesPersistedList, type GroceriesPersistedListModel } from "./groceries-persisted-list";

vi.mock("@/components/groceries/groceries-view-layout-controls", () => ({ GroceriesViewLayoutControls: () => null }));
vi.mock("@/components/groceries/use-groceries-layout-sync", () => ({
  useGroceriesLayoutSync: () => ({
    beginLayoutSync: vi.fn(),
    completeLayoutSync: vi.fn(),
    cancelLayoutSync: vi.fn(),
    isLayoutSyncPending: false,
  }),
}));
vi.mock("@/components/groceries/groceries-persisted-item-row", () => ({
  GroceriesPersistedItemRow: ({ row }: { row: { displayLabel: string } }) => <li>{row.displayLabel}</li>,
}));

function listWith(purchased: boolean): GroceriesPersistedListModel {
  const item = (id: string, displayLabel: string, categoryId: string) => ({
    id,
    displayLabel,
    purchased,
    category: { id: categoryId, name: categoryId },
  });
  return {
    plan: { id: "plan" },
    items: [item("1", "Oat milk", "dairy"), item("2", "Lentils", "pantry")],
    layoutPresets: [],
    activeLayoutPresetId: null,
  } as unknown as GroceriesPersistedListModel;
}

describe("GroceriesPersistedList empty states", () => {
  it("Clear filters empties the search and brings the items back", () => {
    render(<GroceriesPersistedList list={listWith(false)} />);
    const search = screen.getByRole("searchbox", { name: "Search items" });
    fireEvent.change(search, { target: { value: "saffron" } });
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("No items match these filters");
    expect(screen.queryByText("Oat milk")).not.toBeInTheDocument();

    fireEvent.click(within(status).getByRole("button", { name: "Clear filters" }));

    expect(search).toHaveValue("");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText("Oat milk")).toBeInTheDocument();
    expect(screen.getByText("Lentils")).toBeInTheDocument();
  });

  it("Show bought turns the switch on and reveals the bought items", () => {
    render(<GroceriesPersistedList list={listWith(true)} />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Everything's bought");
    expect(screen.queryByText("Oat milk")).not.toBeInTheDocument();

    fireEvent.click(within(status).getByRole("button", { name: "Show bought" }));

    expect(screen.getByRole("switch")).toBeChecked();
    expect(screen.queryByText("Everything's bought")).not.toBeInTheDocument();
    expect(screen.getByText("Oat milk")).toBeInTheDocument();
  });
});
