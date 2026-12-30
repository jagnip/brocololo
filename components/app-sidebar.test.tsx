import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ROUTES } from "@/lib/constants";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";

const navigationState = {
  pathname: "/recipes",
  searchParams: new URLSearchParams(),
};

vi.mock("next/navigation", () => ({
  usePathname: () => navigationState.pathname,
  useSearchParams: () => navigationState.searchParams,
}));

vi.mock("@/components/sidebar-user-menu", () => ({
  SidebarUserMenu: () => <div data-testid="sidebar-user-menu" />,
}));

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}));

// Collapsing enables the menu tooltips, whose Radix popper measures with ResizeObserver (absent in jsdom).
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = ResizeObserverMock;
}

function renderSidebar() {
  return render(
    <SidebarProvider>
      <AppSidebar />
    </SidebarProvider>,
  );
}

describe("AppSidebar meal plan links", () => {
  beforeEach(() => {
    navigationState.pathname = "/recipes";
    navigationState.searchParams = new URLSearchParams();
  });

  it("exposes Meal plan and Log as peer destinations", () => {
    renderSidebar();

    expect(screen.getByRole("link", { name: "Meal plan" })).toHaveAttribute(
      "href",
      ROUTES.planCurrent,
    );
    expect(screen.getByRole("link", { name: "Log" })).toHaveAttribute(
      "href",
      ROUTES.log,
    );
    expect(screen.queryByRole("link", { name: "Manage plan" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Track plan" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log" }).closest("ul")).toBe(
      screen.getByRole("link", { name: "Meal plan" }).closest("ul"),
    );
  });

  it("marks only Meal plan active on a plan page", () => {
    navigationState.pathname = "/plan/plan-1";
    navigationState.searchParams = new URLSearchParams("tab=plan");
    renderSidebar();

    expect(screen.getByRole("link", { name: "Meal plan" })).toHaveAttribute(
      "data-active",
      "true",
    );
    expect(screen.getByRole("link", { name: "Log" })).not.toHaveAttribute(
      "data-active",
      "true",
    );
  });

  it("marks only Log active on a log page", () => {
    navigationState.pathname = ROUTES.logPlanView("plan-1");
    renderSidebar();

    expect(screen.getByRole("link", { name: "Log" })).toHaveAttribute(
      "data-active",
      "true",
    );
    expect(screen.getByRole("link", { name: "Meal plan" })).not.toHaveAttribute(
      "data-active",
      "true",
    );
  });

  it("keeps Rolling meals at the storage route and marks it active", () => {
    navigationState.pathname = ROUTES.storage;
    renderSidebar();

    expect(screen.getByRole("link", { name: "Rolling meals" })).toHaveAttribute("href", "/storage");
    expect(screen.getByRole("link", { name: "Rolling meals" })).toHaveAttribute("data-active", "true");
    expect(screen.getByRole("link", { name: "Meal plan" })).not.toHaveAttribute("data-active", "true");
  });

  it("groups history and library screens under their destinations", () => {
    renderSidebar();

    expect(screen.getByRole("link", { name: "All plans" })).toHaveAttribute("href", ROUTES.planAll);
    expect(screen.getByRole("link", { name: "Past lists" })).toHaveAttribute("href", ROUTES.groceriesPast);
    expect(screen.getByRole("link", { name: "Saved lists" })).toHaveAttribute("href", ROUTES.savedLists);
    expect(screen.getByRole("link", { name: "Past lists" }).closest("li[data-sidebar='menu-item']")).toBe(
      screen.getByRole("link", { name: "Groceries" }).closest("li[data-sidebar='menu-item']"),
    );
  });

  it("highlights only the sub-item on a history screen", () => {
    navigationState.pathname = ROUTES.groceriesPast;
    renderSidebar();

    expect(screen.getByRole("link", { name: "Past lists" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Groceries" })).not.toHaveAttribute("data-active", "true");
  });

  it("highlights Saved lists on a list detail page", () => {
    navigationState.pathname = `${ROUTES.savedLists}/list-1`;
    renderSidebar();

    expect(screen.getByRole("link", { name: "Saved lists" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Groceries" })).not.toHaveAttribute("data-active", "true");
  });
});

describe("AppSidebar footer", () => {
  it("pairs the wordmark with a collapse toggle that flips to expand", () => {
    renderSidebar();

    expect(screen.getAllByText("Turniply").length).toBeGreaterThan(1);
    // fireEvent: a plain click, without the hover that would open the tooltip popper.
    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
  });
});
