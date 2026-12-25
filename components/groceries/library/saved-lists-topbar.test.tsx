import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TopbarProvider, useTopbar } from "@/components/context/topbar-context";
import { SavedListsTopbar } from "./saved-lists-topbar";

function TopbarProbe() {
  const { config } = useTopbar();
  return (
    <div>
      <div data-testid="left">{config?.leftContent}</div>
      <output data-testid="actions">
        {config?.actions.map((action) => action.label).join(",")}
      </output>
      <output data-testid="menu">
        {config?.overflowMenu?.items.map((item) => item.label).join(",")}
      </output>
    </div>
  );
}

function renderTopbar(lists: Array<{ id: string; name: string }>, activeListId: string | null) {
  return render(
    <TopbarProvider>
      <SavedListsTopbar
        lists={lists}
        activeListId={activeListId}
        onActiveListChange={vi.fn()}
        onCreate={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
      <TopbarProbe />
    </TopbarProvider>,
  );
}

describe("SavedListsTopbar", () => {
  it("shows the active list as a switchable crumb with list actions", () => {
    renderTopbar(
      [
        { id: "essentials", name: "Essentials for N" },
        { id: "party", name: "Party" },
      ],
      "essentials",
    );

    expect(screen.getByTestId("left")).toHaveTextContent("List library");
    expect(screen.getByRole("combobox", { name: "Switch saved list" })).toHaveTextContent(
      "Essentials for N",
    );
    expect(screen.getByTestId("actions")).toHaveTextContent(/^Add list$/);
    expect(screen.getByTestId("menu")).toHaveTextContent(/^Rename list,Delete list$/);
  });

  it("shows a single list as static text", () => {
    renderTopbar([{ id: "essentials", name: "Essentials for N" }], "essentials");

    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.getByTestId("left")).toHaveTextContent("Essentials for N");
  });

  it("offers only Add list when there are no lists", () => {
    renderTopbar([], null);

    expect(screen.getByTestId("left")).toHaveTextContent("List library");
    expect(screen.getByTestId("actions")).toHaveTextContent(/^Add list$/);
    expect(screen.getByTestId("menu")).toBeEmptyDOMElement();
  });
});
