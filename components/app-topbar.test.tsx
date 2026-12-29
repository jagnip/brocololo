import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SidebarProvider } from "@/components/ui/sidebar";
import { TopbarProvider } from "@/components/context/topbar-context";
import { TopbarConfigController } from "@/components/topbar-config";
import type { TopbarConfig } from "@/components/context/topbar-context";
import { AppTopbar } from "./app-topbar";

const navigationState = { pathname: "/groceries/p1", searchParams: new URLSearchParams() };

vi.mock("next/navigation", () => ({
  usePathname: () => navigationState.pathname,
  useSearchParams: () => navigationState.searchParams,
}));

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => true }));

function renderWith(config: TopbarConfig) {
  return render(
    <SidebarProvider>
      <TopbarProvider>
        <TopbarConfigController config={config} />
        <AppTopbar />
      </TopbarProvider>
    </SidebarProvider>,
  );
}

describe("AppTopbar mobile header", () => {
  beforeEach(() => {
    navigationState.pathname = "/groceries/p1";
  });

  it("shows a back link to the nearest breadcrumb ancestor and the leaf as title", () => {
    renderWith({
      breadcrumbs: [
        { label: "Groceries", href: "/groceries/current" },
        { label: "Past lists", href: "/groceries/past" },
        { label: "Dec 21 – Dec 27" },
      ],
      actions: [],
    });

    expect(screen.getByRole("link", { name: "Back to Past lists" })).toHaveAttribute("href", "/groceries/past");
    expect(screen.getByRole("heading", { level: 1, name: "Dec 21 – Dec 27" })).toBeInTheDocument();
  });

  it("drops the back link on a tab root", () => {
    renderWith({
      breadcrumbs: [{ label: "Groceries", href: "/groceries/current" }, { label: "Dec 28 – Jan 3" }],
      back: null,
      actions: [],
    });

    expect(screen.queryByRole("link", { name: /^Back to/ })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Dec 28 – Jan 3" })).toBeInTheDocument();
  });

  it("renders icon actions as labelled icon buttons", () => {
    renderWith({
      breadcrumbs: [{ label: "My recipes" }],
      actions: [{ id: "create", label: "Create recipe", href: "/recipes/create", icon: <svg data-testid="plus" /> }],
    });

    expect(screen.getByRole("link", { name: "Create recipe" })).toContainElement(screen.getAllByTestId("plus")[0]);
  });

  it("renders page views as a sub-bar below the main row, not beside the title", () => {
    renderWith({
      breadcrumbs: [{ label: "My recipes" }],
      subNav: <nav aria-label="Recipe view">Active Archived</nav>,
      actions: [],
    });

    const subNav = screen.getByTestId("topbar-sub-nav");
    expect(subNav).toContainElement(screen.getByRole("navigation", { name: "Recipe view" }));
    expect(subNav).not.toContainElement(screen.getByRole("heading", { level: 1, name: "My recipes" }));
  });
});
