import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { stopRollingMealsAction } from "@/actions/rolling-meals-actions";
import { removeStoredMealQuantityAction } from "@/actions/storage-actions";
import { RollingMealsActionsProvider, useRollingMealsActions } from "./rolling-meals-actions";
import type { Item } from "./rolling-meals-data";

const refresh = vi.fn();
const removed = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/actions/rolling-meals-actions", () => ({ adjustRollingMealAction: vi.fn(), stopRollingMealsAction: vi.fn() }));
vi.mock("@/actions/storage-actions", () => ({ adjustStoredMealLotAction: vi.fn(), removeStoredMealQuantityAction: vi.fn() }));

function planned(key: string, ids: string[]): Item {
  return { kind: "planned", key, mealKey: "recipe:r", name: "Soup", group: "earlier", plan: null,
    row: { id: "entry", version: 2, kind: "recipe", recipeId: "r", name: "Soup", count: ids.length, unassignedCount: 0, unitIds: ids } };
}
function Trigger({ items }: { items: Item[] }) {
  const actions = useRollingMealsActions();
  return <button onClick={() => actions.removeMany(items, removed)}>Select remove</button>;
}
async function remove(items: Item[]) {
  const user = userEvent.setup();
  render(<RollingMealsActionsProvider familyMembers={[]}><Trigger items={items} /></RollingMealsActionsProvider>);
  await user.click(screen.getByRole("button", { name: "Select remove" }));
  await user.click(screen.getByRole("button", { name: /^Remove$/ }));
}
beforeEach(() => vi.resetAllMocks());

describe("rolling meals actions", () => {
  it("groups rows and uses the returned version for chunks", async () => {
    vi.mocked(stopRollingMealsAction).mockResolvedValueOnce({ type: "success", version: 7 }).mockResolvedValueOnce({ type: "success", version: 12 });
    const ids = Array.from({ length: 100 }, (_, index) => `unit-${index}`);
    await remove([planned("first", ids.slice(0, 60)), planned("second", ids.slice(60))]);
    await waitFor(() => expect(removed).toHaveBeenCalledWith(["first", "second"]));
    expect(stopRollingMealsAction).toHaveBeenNthCalledWith(1, { entryId: "entry", expectedVersion: 2, unitIds: ids.slice(0, 99) });
    expect(stopRollingMealsAction).toHaveBeenNthCalledWith(2, { entryId: "entry", expectedVersion: 7, unitIds: ids.slice(99) });
    expect(refresh).toHaveBeenCalled();
  });

  it.each(["conflict", "throw"])("retains a partially processed row on %s", async (failure) => {
    vi.mocked(stopRollingMealsAction).mockResolvedValueOnce({ type: "success", version: 3 });
    if (failure === "throw") vi.mocked(stopRollingMealsAction).mockRejectedValueOnce(new Error("network"));
    else vi.mocked(stopRollingMealsAction).mockResolvedValueOnce({ type: "conflict" });
    const ids = Array.from({ length: 100 }, (_, index) => `unit-${index}`);
    await remove([planned("first", ids.slice(0, 50)), planned("second", ids.slice(50))]);
    await waitFor(() => expect(removed).toHaveBeenCalledWith(["first"]));
    expect(stopRollingMealsAction).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenCalled();
  });

  it("keeps failed cooked rows selected and reports the server error", async () => {
    const item: Item = { kind: "cooked", key: "cooked", mealKey: "recipe:r", name: "Soup", lot: {
      id: "lot", count: 2, version: 1, cookedAt: new Date(), audience: [], sourcePlan: null,
      recipe: { id: "r", name: "Soup", slug: "soup", archivedAt: null, excludeFromPlanner: false },
    } };
    vi.mocked(removeStoredMealQuantityAction).mockResolvedValue({ type: "error", message: "Storage changed elsewhere." });
    await remove([item]);
    await waitFor(() => expect(removed).toHaveBeenCalledWith([]));
    expect(refresh).toHaveBeenCalled();
  });
});
