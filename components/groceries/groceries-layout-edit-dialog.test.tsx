import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GroceriesLayoutEditDialog } from "./groceries-layout-edit-dialog";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/actions/shopping-list-actions", () => ({
  saveShoppingLayoutPresetAction: vi.fn(),
  renameShoppingLayoutPresetAction: vi.fn(),
  updateShoppingLayoutPresetAction: vi.fn(),
  deleteShoppingLayoutPresetAction: vi.fn(),
}));
vi.mock("@/components/groceries/groceries-layout-category-list", () => ({
  GroceriesLayoutCategoryList: ({ orderedCategoryIds, onOrderChange }: { orderedCategoryIds: string[]; onOrderChange: (ids: string[]) => void }) => (
    <button onClick={() => onOrderChange([...orderedCategoryIds].reverse())}>{orderedCategoryIds.join(",")}</button>
  ),
}));

import { renameShoppingLayoutPresetAction, saveShoppingLayoutPresetAction, updateShoppingLayoutPresetAction } from "@/actions/shopping-list-actions";

const categories = [{ id: "a", name: "A" }, { id: "b", name: "B" }];
const presets = [{ id: "one", name: "Shop", isBuiltIn: false, categoryOrderIds: ["a", "b"] }];
const defaultOrder = ["a", "b"];

describe("GroceriesLayoutEditDialog", () => {
  beforeEach(() => vi.resetAllMocks());

  it.each(["create", "edit"] as const)("keeps the %s draft open and shows a server name error", async (mode) => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    vi.mocked(saveShoppingLayoutPresetAction).mockResolvedValue({ type: "error", message: "A layout with this name already exists." });
    vi.mocked(renameShoppingLayoutPresetAction).mockResolvedValue({ type: "error", message: "A layout with this name already exists." });
    render(<GroceriesLayoutEditDialog open onOpenChange={onOpenChange} mode={mode} planId="plan" categories={categories} presets={presets} activePresetId="one" defaultCategoryOrderIds={defaultOrder} />);
    const input = screen.getByLabelText("Layout name");
    await user.clear(input);
    await user.type(input, "Duplicate");
    await user.click(screen.getByRole("button", { name: "a,b" }));
    await user.click(screen.getByRole("button", { name: mode === "create" ? "Create layout" : "Save layout" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("A layout with this name already exists.");
    expect(input).toHaveValue("Duplicate");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("button", { name: "b,a" })).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    await waitFor(() => expect(input).toBeEnabled());
    await user.type(input, "x");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("rejects the reserved name inline", async () => {
    const user = userEvent.setup();
    render(<GroceriesLayoutEditDialog open onOpenChange={vi.fn()} mode="create" planId="plan" categories={categories} presets={presets} activePresetId="one" defaultCategoryOrderIds={defaultOrder} />);
    await user.type(screen.getByLabelText("Layout name"), " default ");
    await user.click(screen.getByRole("button", { name: "Create layout" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/reserved/i);
    expect(saveShoppingLayoutPresetAction).not.toHaveBeenCalled();
  });

  it("keeps the draft when saving the order fails after a rename", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    vi.mocked(renameShoppingLayoutPresetAction).mockResolvedValue({ type: "success" });
    vi.mocked(updateShoppingLayoutPresetAction).mockResolvedValue({ type: "error", message: "Could not save grocery layout. Try again." });
    render(<GroceriesLayoutEditDialog open onOpenChange={onOpenChange} mode="edit" planId="plan" categories={categories} presets={presets} activePresetId="one" defaultCategoryOrderIds={defaultOrder} />);
    await user.clear(screen.getByLabelText("Layout name"));
    await user.type(screen.getByLabelText("Layout name"), "New name");
    await user.click(screen.getByRole("button", { name: "Save layout" }));
    await waitFor(() => expect(updateShoppingLayoutPresetAction).toHaveBeenCalled());
    expect(screen.getByLabelText("Layout name")).toHaveValue("New name");
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    await waitFor(() => expect(screen.getByRole("button", { name: "Save layout" })).toBeEnabled());
    vi.mocked(updateShoppingLayoutPresetAction).mockResolvedValue({ type: "success" });
    await user.click(screen.getByRole("button", { name: "Save layout" }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(renameShoppingLayoutPresetAction).toHaveBeenCalledTimes(1);
  });
});
