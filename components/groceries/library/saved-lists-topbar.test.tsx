import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TopbarProvider, useTopbar } from "@/components/context/topbar-context";
import { SavedListsTopbar } from "./saved-lists-topbar";

function TopbarProbe() {
  const { config } = useTopbar();
  return (
    <div>
      <output data-testid="crumbs">
        {config?.breadcrumbs?.map((crumb) => crumb.label).join(" › ")}
      </output>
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

function renderTopbar(hasActiveList: boolean) {
  return render(
    <TopbarProvider>
      <SavedListsTopbar
        hasActiveList={hasActiveList}
        onCreate={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />
      <TopbarProbe />
    </TopbarProvider>,
  );
}

describe("SavedListsTopbar", () => {
  it("shows a static trail with list actions, without a picker", () => {
    renderTopbar(true);

    expect(screen.getByTestId("crumbs")).toHaveTextContent(/^Groceries › Saved lists$/);
    expect(screen.getByTestId("left")).toBeEmptyDOMElement();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.getByTestId("actions")).toHaveTextContent(/^Add list$/);
    expect(screen.getByTestId("menu")).toHaveTextContent(/^Rename list,Delete list$/);
  });

  it("offers only Add list when there are no lists", () => {
    renderTopbar(false);

    expect(screen.getByTestId("crumbs")).toHaveTextContent(/^Groceries › Saved lists$/);
    expect(screen.getByTestId("actions")).toHaveTextContent(/^Add list$/);
    expect(screen.getByTestId("menu")).toBeEmptyDOMElement();
  });
});
