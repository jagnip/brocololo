import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { GroceriesTopbarConfig } from "./groceries-topbar-config";

const mocks = vi.hoisted(() => ({ copy: vi.fn(), success: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/groceries/plan" }));
vi.mock("sonner", () => ({ toast: { success: mocks.success } }));
vi.mock("@/actions/ingredient-list-actions", () => ({ copyGroceryListAction: mocks.copy }));
vi.mock("@/components/groceries/groceries-share-dialog", () => ({ GroceriesShareDialog: () => null }));
vi.mock("@/components/groceries/groceries-topbar-state-context", () => ({ useGroceriesTopbarState: () => ({ state: {} }) }));
vi.mock("@/components/topbar-config", () => ({ TopbarConfigController: ({ config }: { config: { overflowMenu?: { items: Array<{ id: string; label: string; onSelect: () => void }> } } }) => <>{config.overflowMenu?.items.map((item) => <button key={item.id} onClick={item.onSelect}>{item.label}</button>)}</> }));

it("opens the save dialog, displays an error, and saves on retry", async () => {
  mocks.copy.mockReset();
  mocks.copy.mockResolvedValueOnce({ type: "error", message: "You already have a list called Weekly" });
  mocks.copy.mockResolvedValueOnce({ type: "success", listId: "saved" });
  render(<GroceriesTopbarConfig planId="plan" planDateRangeLabel="Week" canEdit />);
  fireEvent.click(screen.getByRole("button", { name: "Save as list" }));
  fireEvent.change(screen.getByLabelText("List name"), { target: { value: "Weekly" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("You already have a list called Weekly");
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(mocks.success).toHaveBeenCalledWith("List saved."));
  expect(mocks.copy).toHaveBeenCalledWith({ planId: "plan", name: "Weekly" });
});
