import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPlan, deletePlanById, generateBaselineLogForPlan, updatePlan } from "@/lib/db/planner";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  deletePlanAction,
  savePlan,
  updateSavedPlan,
} from "./planner-actions";
import { ROUTES } from "@/lib/constants";
import { createMockRecipe } from "@/lib/tests/test-helpers";

vi.mock("@/lib/auth/session", () => ({
  requireUser: vi.fn().mockResolvedValue({ id: "user-1" }),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

vi.mock("@/lib/db/planner", () => ({
  createPlan: vi.fn(),
  updatePlan: vi.fn(),
  deletePlanById: vi.fn(),
  generateBaselineLogForPlan: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

describe("planner-actions collisions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("opens the saved plan without creating a baseline log", async () => {
    vi.mocked(createPlan).mockResolvedValueOnce({
      type: "success",
      plan: { id: "plan-1" } as Awaited<ReturnType<typeof import("@/lib/db").prisma.plan.create>>,
    });

    await expect(savePlan([{
      date: new Date("2026-04-08T00:00:00.000Z"),
      mealType: "DINNER",
      recipe: null,
      customMeal: null,
      alternatives: [],
      used: false,
    }])).rejects.toThrow("NEXT_REDIRECT");
    expect(generateBaselineLogForPlan).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith(ROUTES.planView("plan-1"));
  });

  it("savePlan forwards date_conflict from createPlan", async () => {
    vi.mocked(createPlan).mockResolvedValueOnce({
      type: "date_conflict",
      dates: ["2026-04-08"],
      conflictingLogIds: ["log-2"],
      conflictingPlanIds: ["plan-2"],
    } as any);

    const result = await savePlan([
      {
        date: new Date("2026-04-08T00:00:00.000Z"),
        mealType: "DINNER" as any,
        recipe: null,
        customMeal: null,
        alternatives: [],
        used: false,
      },
    ]);

    expect(result).toEqual({
      type: "date_conflict",
      dates: ["2026-04-08"],
      conflictingLogIds: ["log-2"],
      conflictingPlanIds: ["plan-2"],
    });
  });

  it("updateSavedPlan forwards date_conflict from updatePlan", async () => {
    vi.mocked(updatePlan).mockResolvedValueOnce({
      type: "date_conflict",
      dates: ["2026-04-08"],
      conflictingLogIds: ["log-2"],
      conflictingPlanIds: ["plan-2"],
    } as any);

    const result = await updateSavedPlan("plan-1", [
      {
        date: new Date("2026-04-08T00:00:00.000Z"),
        mealType: "DINNER" as any,
        recipeId: null,
        customMeal: null,
        alternativeRecipeIds: [],
        cookingFamilyMemberIds: ["member-1"],
        used: false,
      },
    ], { expectedVersion: 0 });

    expect(result).toEqual({
      type: "date_conflict",
      dates: ["2026-04-08"],
      conflictingLogIds: ["log-2"],
      conflictingPlanIds: ["plan-2"],
    });
  });
});

describe("updateSavedPlan", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects missing versions before writing", async () => {
    const slot = { date: new Date("2026-03-30T00:00:00.000Z"), mealType: "DINNER" as const, recipeId: null, customMeal: null, alternativeRecipeIds: [], cookingFamilyMemberIds: [], used: false };
    expect(await updateSavedPlan("plan-1", [slot])).toEqual({ type: "error", message: "This plan changed elsewhere. Reload before saving." });
    expect(updatePlan).not.toHaveBeenCalled();
  });

  it("forwards version conflicts without revalidation", async () => {
    vi.mocked(updatePlan).mockResolvedValueOnce({ type: "version_conflict" });
    const slot = { date: new Date("2026-03-30T00:00:00.000Z"), mealType: "DINNER" as const, recipeId: null, customMeal: null, alternativeRecipeIds: [], cookingFamilyMemberIds: ["member-1"], used: false };
    expect(await updateSavedPlan("plan-1", [slot], { expectedVersion: 2 })).toEqual({ type: "version_conflict" });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("parses, preserves and defaults saved flags before calling the DB", async () => {
    vi.mocked(updatePlan).mockResolvedValue({ type: "success", version: 1 });
    const slot = { date: new Date("2026-03-30T00:00:00.000Z"), mealType: "DINNER" as const, recipeId: "recipe-1", customMeal: null, alternativeRecipeIds: [], cookingFamilyMemberIds: ["member-1"], used: false };
    await updateSavedPlan("plan-1", [slot, { ...slot, isRolledOver: true, alreadyCooked: true }, { ...slot, recipeId: null, isRolledOver: true, alreadyCooked: true }], { expectedVersion: 0 });
    expect(vi.mocked(updatePlan).mock.calls[0]?.[2]).toEqual([
      { ...slot, isRolledOver: false, alreadyCooked: false, extraPortions: 0 },
      { ...slot, isRolledOver: true, alreadyCooked: true, extraPortions: 0 },
      { ...slot, recipeId: null, isRolledOver: false, alreadyCooked: false, extraPortions: 0 },
    ]);
  });

  it("serializes create-plan flags with defaults and clears empty-slot flags", async () => {
    vi.mocked(createPlan).mockResolvedValue({ type: "date_conflict", dates: [], conflictingLogIds: [], conflictingPlanIds: [] });
    const slot = { date: new Date("2026-03-30T00:00:00.000Z"), mealType: "DINNER" as const, recipe: createMockRecipe(), customMeal: null, alternatives: [], used: false };
    await savePlan([slot, { ...slot, isRolledOver: true, alreadyCooked: true }, { ...slot, recipe: null, isRolledOver: true, alreadyCooked: true }]);
    expect(vi.mocked(createPlan).mock.calls[0]?.[3]).toEqual([
      { ...slot, isRolledOver: false, alreadyCooked: false, extraPortions: undefined },
      { ...slot, isRolledOver: true, alreadyCooked: true, extraPortions: undefined },
      { ...slot, recipe: null, isRolledOver: false, alreadyCooked: false, extraPortions: 0 },
    ]);
  });

  it("revalidates root on success", async () => {
    vi.mocked(updatePlan).mockResolvedValue({ type: "success", version: 1 });

    const result = await updateSavedPlan("plan-1", [
      {
        date: new Date("2026-03-30T00:00:00.000Z"),
        mealType: "DINNER",
        recipeId: "recipe-1",
        customMeal: null,
        alternativeRecipeIds: [],
        cookingFamilyMemberIds: ["member-1"],
        used: false,
      },
    ], { expectedVersion: 0 });

    expect(result).toEqual({ type: "success", version: 1 });
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("returns error when update fails", async () => {
    vi.mocked(updatePlan).mockRejectedValue(new Error("db failed"));

    const result = await updateSavedPlan("plan-1", [
      {
        date: new Date("2026-03-30T00:00:00.000Z"),
        mealType: "DINNER",
        recipeId: "recipe-1",
        customMeal: null,
        alternativeRecipeIds: [],
        cookingFamilyMemberIds: ["member-1"],
        used: false,
      },
    ], { expectedVersion: 0 });

    expect(result).toEqual({ type: "error", message: "Couldn't update plan. Try again." });
  });
});

describe("deletePlanAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns error when plan id is missing", async () => {
    const result = await deletePlanAction("");
    expect(result).toEqual({ type: "error", message: "Missing plan id." });
    expect(deletePlanById).not.toHaveBeenCalled();
  });

  it("deletes plan and returns success", async () => {
    vi.mocked(deletePlanById).mockResolvedValue(undefined);
    const result = await deletePlanAction("plan-1");
    expect(result).toEqual({ type: "success" });
    expect(deletePlanById).toHaveBeenCalledWith("user-1", "plan-1");
    expect(revalidatePath).toHaveBeenCalledWith(ROUTES.planCurrent);
    expect(revalidatePath).toHaveBeenCalledWith(ROUTES.log);
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });
});
