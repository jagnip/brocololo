import { describe, expect, it, vi } from "vitest";
import { deletePlanById, updatePlan } from "./planner";
import { prisma } from "./index";
import { PlannerMealType } from "@/src/generated/client";

vi.mock("./index", () => ({ prisma: { $transaction: vi.fn() } }));
vi.mock("./rolling-meals", () => ({
  deleteRollingPlanTx: vi.fn(), ensureRollingLifecycleTx: vi.fn(), syncRollingPlanTx: vi.fn(),
  reconcileRollingBatchRemaindersTx: vi.fn(async (_tx, _user, _plan, batches) => batches),
  verifyRollingBatchAssignmentsTx: vi.fn(),
}));

describe("plan log persistence", () => {
  it("snapshots linked custom names before deleting the plan", async () => {
    const updateMany = vi.fn();
    const deletePlan = vi.fn();
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) =>
      (callback as (tx: unknown) => Promise<unknown>)({
        $queryRaw: vi.fn(),
        plan: { findFirst: vi.fn().mockResolvedValue({ id: "plan" }), delete: deletePlan },
        planSlot: { findMany: vi.fn().mockResolvedValue([{ id: "slot", customName: "Curry" }]) },
        logEntryRecipe: { updateMany },
      }),
    );
    await deletePlanById("user", "plan");
    expect(updateMany).toHaveBeenCalledWith({
      where: { planSlotId: "slot", sourceRecipeId: null, customName: null },
      data: { customName: "Curry" },
    });
    expect(updateMany.mock.invocationCallOrder[0]).toBeLessThan(deletePlan.mock.invocationCallOrder[0]!);
  });

  it.each([true, false])("relinks only a surviving placement (survives: %s)", async (survives) => {
    const date = new Date("2026-03-17T00:00:00.000Z");
    const oldSlot = { id: "old-slot", placementId: "placement", date, mealType: PlannerMealType.DINNER,
      recipeId: null, customName: "Curry", used: false, alreadyCooked: false,
      isRolledOver: false, batchGroupId: null, customIngredients: [] };
    const incoming = { date, mealType: PlannerMealType.DINNER, recipeId: null,
      customMeal: survives ? { name: "Curry", ingredients: [] } : null,
      placementId: survives ? "placement" : null, alternativeRecipeIds: [], cookingFamilyMemberIds: [], used: false };
    const relink = vi.fn();
    const snapshot = vi.fn();
    const removeSlots = vi.fn();
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) =>
      (callback as (tx: unknown) => Promise<unknown>)({
        $queryRaw: vi.fn(),
        plan: { updateMany: vi.fn().mockResolvedValue({ count: 1 }),
          findFirst: vi.fn().mockResolvedValue({ id: "plan", log: null, slots: [oldSlot], batches: [], resolvedBatchRemainders: [] }),
          update: vi.fn().mockResolvedValue({ slots: survives ? [{ ...oldSlot, id: "new-slot" }] : [] }) },
        planSlot: { deleteMany: removeSlots }, planSlotAlternative: { deleteMany: vi.fn() },
        planBatch: { deleteMany: vi.fn() }, planAudienceMember: { deleteMany: vi.fn() },
        logEntryRecipe: { findMany: vi.fn().mockResolvedValue([{ id: "link", planSlotId: "old-slot" }]), updateMany: snapshot, update: relink },
      }),
    );
    await updatePlan("user", "plan", [incoming], { expectedVersion: 0 });
    expect(snapshot).toHaveBeenCalledWith({
      where: { planSlotId: "old-slot", sourceRecipeId: null, customName: null }, data: { customName: "Curry" },
    });
    expect(snapshot.mock.invocationCallOrder[0]).toBeLessThan(removeSlots.mock.invocationCallOrder[0]!);
    if (survives) expect(relink).toHaveBeenCalledWith({ where: { id: "link" }, data: { planSlotId: "new-slot" } });
    else expect(relink).not.toHaveBeenCalled();
  });
});
