import { describe, expect, it, vi } from "vitest";
import { prisma } from "./index";
import { createPlan, updatePlan } from "./planner";
import type { SlotInputType, SlotSaveData } from "@/types/planner";

vi.mock("./index", () => ({ prisma: { $transaction: vi.fn() } }));
vi.mock("./rolling-meals", () => ({
  ensureRollingLifecycleTx: vi.fn(), syncRollingPlanTx: vi.fn(),
  reconcileRollingBatchRemaindersTx: vi.fn(), verifyRollingBatchAssignmentsTx: vi.fn(), deleteRollingPlanTx: vi.fn(),
}));

const date = new Date("2026-04-20T00:00:00.000Z");
const customMeal = { name: "Lunch", ingredients: [{ ingredientId: "hidden", unitId: null, amount: 1 }] };
const common = { date, mealType: "LUNCH" as const, customMeal, used: false };

describe("planner catalog ingredient validation", () => {
  it.each(["create", "update"] as const)("rejects unavailable custom ingredient IDs on %s", async (operation) => {
    const ingredientFindMany = vi.fn().mockResolvedValue([]);
    const create = vi.fn();
    const tx = {
      ingredient: { findMany: ingredientFindMany },
      planSlot: { findMany: vi.fn().mockResolvedValue([]) },
      logEntry: { findMany: vi.fn().mockResolvedValue([]) },
      $queryRaw: vi.fn(),
      plan: { create, updateMany: vi.fn().mockResolvedValue({ count: 1 }), findFirst: vi.fn().mockResolvedValue({ id: "plan" }) },
    };
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) =>
      (callback as (tx: unknown) => Promise<unknown>)(tx),
    );
    const result = operation === "create"
      ? createPlan("owner", date, date, [{ ...common, recipe: null, alternatives: [] } satisfies SlotInputType])
      : updatePlan("owner", "plan", [{ ...common, recipeId: null, alternativeRecipeIds: [], cookingFamilyMemberIds: [] } satisfies SlotSaveData], { expectedVersion: 1 });
    await expect(result).rejects.toThrow("INGREDIENT_NOT_FOUND");
    expect(ingredientFindMany).toHaveBeenCalledWith({
      where: { id: { in: ["hidden"] }, logOnly: false, OR: [{ userId: null }, { userId: "owner" }] },
      select: { id: true },
    });
    expect(create).not.toHaveBeenCalled();
  });
});
