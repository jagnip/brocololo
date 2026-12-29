import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { listPlannedStorageMeals } from "@/lib/db/rolling-meals";
import { prisma } from "@/lib/db/index";
import { ensureSelfFamilyMember } from "@/lib/db/family-members";
import { StoragePageContainer } from "./storage-page-container";

vi.mock("@/lib/auth/session", () => ({ requireUser: vi.fn().mockResolvedValue({ id: "user" }) }));
vi.mock("@/lib/db/family-members", () => ({ ensureSelfFamilyMember: vi.fn().mockResolvedValue([]) }));
vi.mock("@/lib/db/storage", () => ({ listStoredMealLots: vi.fn().mockResolvedValue([]) }));
vi.mock("@/lib/db/rolling-meals", () => ({
  listPlannedStorageMeals: vi.fn().mockResolvedValue({ latestPlan: null, latest: [], earlier: [], unscheduled: [] }),
}));
vi.mock("@/lib/db/index", () => ({ prisma: {
  recipe: { findMany: vi.fn().mockResolvedValue([]) },
  rollingMealUnit: { findMany: vi.fn().mockResolvedValue([]) },
  planSlot: { findMany: vi.fn().mockResolvedValue([]) },
  plan: { findMany: vi.fn().mockResolvedValue([]) },
} }));
const ledger = vi.hoisted(() => vi.fn());
vi.mock("./rolling-meals-ledger", () => ({ RollingMealsLedger: (props: unknown) => { ledger(props); return null; } }));

describe("StoragePageContainer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listPlannedStorageMeals).mockResolvedValue({ latestPlan: null, latest: [], earlier: [], unscheduled: [] });
    vi.mocked(prisma.recipe.findMany).mockResolvedValue([]);
    vi.mocked(prisma.rollingMealUnit.findMany).mockResolvedValue([]);
    vi.mocked(prisma.planSlot.findMany).mockResolvedValue([]);
    vi.mocked(prisma.plan.findMany).mockResolvedValue([]);
    vi.mocked(ensureSelfFamilyMember).mockResolvedValue([]);
  });

  it("reads all pending meals without initializing or capturing the queue", async () => {
    await StoragePageContainer();
    expect(listPlannedStorageMeals).toHaveBeenCalledExactlyOnceWith("user");
  });

  it("renders an actionable migration message instead of an empty queue", async () => {
    vi.mocked(listPlannedStorageMeals).mockRejectedValueOnce(Object.assign(new Error("Migration needed"), { code: "ROLLING_MIGRATION_REQUIRED" }));
    render(await StoragePageContainer());
    expect(screen.getByRole("alert")).toHaveTextContent("Rolling meals need migration");
    expect(screen.getByRole("alert")).toHaveTextContent("Contact support, then reload this page.");
    expect(listPlannedStorageMeals).toHaveBeenCalledExactlyOnceWith("user");
  });

  it("does not hide unrelated repository failures", async () => {
    vi.mocked(listPlannedStorageMeals).mockRejectedValueOnce(new Error("Database unavailable"));
    await expect(StoragePageContainer()).rejects.toThrow("Database unavailable");
  });

  it("scopes metadata reads and preserves member identities without guessing batch audiences", async () => {
    vi.mocked(ensureSelfFamilyMember).mockResolvedValue([
      { id: "a", name: "Alex", isSelf: true, sortOrder: 0, portionMultiplier: 1 },
      { id: "b", name: "Alex", isSelf: false, sortOrder: 1, portionMultiplier: 1 },
    ]);
    vi.mocked(listPlannedStorageMeals).mockResolvedValue({ latestPlan: null, latest: [], earlier: [], unscheduled: [
      { id: "entry", version: 1, count: 2, unassignedCount: 2, unitIds: ["one", "two"], kind: "recipe", recipeId: "recipe", name: "Dinner" },
    ] });
    vi.mocked(prisma.rollingMealUnit.findMany).mockResolvedValue([
      { id: "one", currentPlanId: null, placementId: null, sourcePlanId: "plan", sourcePlacementId: "slot" },
      { id: "two", currentPlanId: null, placementId: null, sourcePlanId: "plan", sourcePlacementId: null },
    ] as never);
    vi.mocked(prisma.planSlot.findMany).mockResolvedValue([
      { planId: "plan", placementId: "slot", audienceMembers: [
        { familyMember: { id: "b", name: "Alex", sortOrder: 1 } },
        { familyMember: { id: "a", name: "Alex", sortOrder: 0 } },
      ] },
    ] as never);
    render(await StoragePageContainer());
    expect(prisma.recipe.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "user", id: { in: ["recipe"] } } }));
    expect(prisma.rollingMealUnit.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: { in: ["one", "two"] }, entry: { userId: "user" } } }));
    expect(prisma.planSlot.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ plan: { userId: "user" } }) }));
    expect(prisma.plan.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "user", id: { in: ["plan"] } } }));
    expect(ledger).toHaveBeenCalledWith(expect.objectContaining({
      household: [{ id: "a", name: "Alex" }, { id: "b", name: "Alex" }],
      unitAudience: { one: [{ id: "a", name: "Alex" }, { id: "b", name: "Alex" }], two: [] },
    }));
  });

  it("propagates metadata read failures", async () => {
    vi.mocked(prisma.recipe.findMany).mockRejectedValueOnce(new Error("metadata unavailable"));
    await expect(StoragePageContainer()).rejects.toThrow("metadata unavailable");
  });

  it("does not assign a previous slot audience to a current batch remainder", async () => {
    vi.mocked(listPlannedStorageMeals).mockResolvedValue({ latestPlan: null, latest: [], earlier: [{
      id: "entry", version: 1, count: 1, unassignedCount: 0, unitIds: ["one"], kind: "recipe", recipeId: "recipe", name: "Dinner",
    }], unscheduled: [] });
    vi.mocked(prisma.rollingMealUnit.findMany).mockResolvedValue([{
      id: "one", currentPlanId: "current", placementId: null, sourcePlanId: "old", sourcePlacementId: "slot",
    }] as never);
    vi.mocked(prisma.planSlot.findMany).mockResolvedValue([{
      planId: "old", placementId: "slot", audienceMembers: [{ familyMember: { id: "a", name: "Alex", sortOrder: 0 } }],
    }] as never);
    render(await StoragePageContainer());
    expect(ledger).toHaveBeenCalledWith(expect.objectContaining({ unitAudience: { one: [] } }));
  });
});
