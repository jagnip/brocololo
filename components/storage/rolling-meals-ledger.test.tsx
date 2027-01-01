import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RollingMealsLedger } from "./rolling-meals-ledger";
import type { Item } from "./rolling-meals-data";

vi.mock("./rolling-meals-actions", () => ({
  RollingMealsActionsProvider: ({ children }: { children: React.ReactNode }) => children,
  useRollingMealsActions: () => ({ adjustCooked: vi.fn(), adjustPlanned: vi.fn(), removeMany: vi.fn(), discardCooked: vi.fn(), stopRolling: vi.fn() }),
}));

const people = [
  { id: "1", name: "Alice Smith" }, { id: "2", name: "Alice Smith" },
  { id: "3", name: "Bob" }, { id: "4", name: "Chloé" }, { id: "5", name: "李" },
];
const items: Item[] = [
  { kind: "planned", key: "soup", mealKey: "recipe:soup", name: "Soup", group: "unscheduled", plan: null,
    row: { id: "soup", version: 1, kind: "recipe", recipeId: "soup", name: "Soup", count: 1, unassignedCount: 1, unitIds: ["one"] } },
  { kind: "planned", key: "stew", mealKey: "recipe:stew", name: "Stew", group: "latest", plan: null,
    row: { id: "stew", version: 1, kind: "recipe", recipeId: "stew", name: "Stew", count: 1, unassignedCount: 0, unitIds: ["two"] } },
];
const props = { items, recipeInfo: { soup: { href: "/recipes/soup", imageUrl: null } }, unitAudience: { one: people, two: [] }, household: people, familyMembers: [] };
let mobile = false;

beforeEach(() => {
  mobile = false;
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: mobile, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("RollingMealsLedger", () => {
  it("explains which meals will appear when there are none", () => {
    render(<RollingMealsLedger {...props} items={[]} />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("No rolling meals");
    expect(status).toHaveTextContent("Cooked meals in storage and planned meals you haven't cooked yet will appear here.");
  });

  it("supports desktop partial selection, select all, clear and Escape", async () => {
    const user = userEvent.setup();
    render(<RollingMealsLedger {...props} />);
    const toolbar = screen.getByRole("toolbar", { name: "Meal selection" });
    expect(within(toolbar).getByRole("button", { name: "Remove 0 selected" })).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: "Select Soup" }));
    expect(within(toolbar).getByText("1 selected")).toBeInTheDocument();
    expect(within(toolbar).getByRole("button", { name: "Adjust Soup" })).toBeEnabled();
    await user.click(within(toolbar).getByRole("checkbox", { name: "Select all" }));
    expect(within(toolbar).getByText("2 selected")).toBeInTheDocument();
    expect(within(toolbar).queryByRole("button", { name: /Adjust/ })).not.toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(within(toolbar).getByText("0 selected")).toBeInTheDocument();
    await user.click(within(toolbar).getByRole("checkbox", { name: "Select all" }));
    await user.click(within(toolbar).getByRole("button", { name: "Clear selection" }));
    expect(within(toolbar).getByText("0 selected")).toBeInTheDocument();
  });

  it("keeps links and audience overflow independent of mobile selection", async () => {
    mobile = true;
    const user = userEvent.setup();
    render(<RollingMealsLedger {...props} />);
    const link = screen.getByRole("link", { name: "Soup" });
    expect(link).toHaveAttribute("href", "/recipes/soup");
    await user.click(screen.getByRole("button", { name: "Select Soup" }));
    const bar = screen.getByRole("toolbar", { name: "Selected meals" });
    const navigation = new MouseEvent("click", { bubbles: true, cancelable: true });
    link.addEventListener("click", (event) => event.preventDefault(), { once: true });
    fireEvent(link, navigation);
    expect(within(bar).getByText("1 selected")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "2 more: Chloé, 李" })[0]);
    await user.click(screen.getByText("Chloé"));
    expect(within(bar).getByText("1 selected")).toBeInTheDocument();
    await user.click(within(bar).getByRole("button", { name: "Clear selection" }));
    expect(screen.queryByRole("toolbar", { name: "Selected meals" })).not.toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/recipes/soup");
  });

  it("exposes duplicate audience names and distinguishes missing audiences", () => {
    render(<RollingMealsLedger {...props} />);
    expect(screen.getAllByText("Alice Smith, Alice Smith, Bob").length).toBeGreaterThan(0);
    expect(screen.getAllByText("AS").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Unknown audience").length).toBeGreaterThan(0);
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: "2 more: Chloé, 李" }).length).toBeGreaterThan(0);
  });

  it("cancels unfinished long presses and suppresses the completed press click", () => {
    mobile = true;
    vi.useFakeTimers();
    const { unmount } = render(<RollingMealsLedger {...props} />);
    const row = screen.getByRole("row", { name: /Soup/ });
    const press = () => fireEvent.pointerDown(row, { pointerType: "touch", clientX: 0, clientY: 0 });
    press();
    fireEvent.pointerMove(row, { pointerType: "touch", clientX: 20, clientY: 0 });
    act(() => vi.advanceTimersByTime(450));
    expect(row).toHaveAttribute("aria-selected", "false");
    press(); fireEvent.pointerUp(row); act(() => vi.advanceTimersByTime(450));
    press(); fireEvent.pointerCancel(row); act(() => vi.advanceTimersByTime(450));
    press(); fireEvent.scroll(window); act(() => vi.advanceTimersByTime(450));
    expect(row).toHaveAttribute("aria-selected", "false");
    press(); act(() => vi.advanceTimersByTime(449));
    expect(row).toHaveAttribute("aria-selected", "false");
    act(() => vi.advanceTimersByTime(1));
    fireEvent.pointerUp(row);
    fireEvent.click(row);
    expect(row).toHaveAttribute("aria-selected", "true");
    fireEvent.click(row);
    expect(row).toHaveAttribute("aria-selected", "false");
    press();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
