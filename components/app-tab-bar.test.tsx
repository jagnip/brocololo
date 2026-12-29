import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ROUTES } from "@/lib/constants";
import { AppTabBar } from "./app-tab-bar";

const navigationState = { pathname: "/recipes", searchParams: new URLSearchParams() };
const push = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => navigationState.pathname,
  useSearchParams: () => navigationState.searchParams,
  useRouter: () => ({ push }),
}));

describe("AppTabBar", () => {
  beforeEach(() => {
    navigationState.pathname = "/recipes";
    navigationState.searchParams = new URLSearchParams();
    push.mockClear();
    window.sessionStorage.clear();
  });

  it("shows the five tabs with their roots", () => {
    render(<AppTabBar />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Plan" })).toHaveAttribute("href", ROUTES.planCurrent);
    expect(screen.getByRole("link", { name: "Log" })).toHaveAttribute("href", ROUTES.log);
    expect(screen.getByRole("link", { name: "Groceries" })).toHaveAttribute("href", ROUTES.groceriesCurrent);
    expect(screen.getByRole("link", { name: "Recipes" })).toHaveAttribute("href", ROUTES.recipes);
    expect(screen.getByRole("link", { name: "More" })).toHaveAttribute("href", ROUTES.more);
  });

  it("marks the tab that owns the current screen", () => {
    navigationState.pathname = ROUTES.savedLists;
    render(<AppTabBar />);
    expect(screen.getByRole("link", { name: "Groceries" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Recipes" })).not.toHaveAttribute("aria-current");
  });

  it("returns to the last screen visited inside another tab", () => {
    navigationState.pathname = ROUTES.planAll;
    const { unmount } = render(<AppTabBar />);
    unmount();

    navigationState.pathname = ROUTES.recipes;
    render(<AppTabBar />);
    fireEvent.click(screen.getByRole("link", { name: "Plan" }));
    expect(push).toHaveBeenCalledWith(ROUTES.planAll);
  });

  it("lets the active tab link go to its root", () => {
    navigationState.pathname = ROUTES.recipe("soup");
    render(<AppTabBar />);
    fireEvent.click(screen.getByRole("link", { name: "Recipes" }));
    // Default link navigation to the root, no programmatic push.
    expect(push).not.toHaveBeenCalled();
  });
});
