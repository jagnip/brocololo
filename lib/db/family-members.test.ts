import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteFamilyMember, getFamilyMemberRecipeImpact } from "./family-members";

vi.mock("./index", () => ({
  prisma: {
    familyMember: { findFirst: vi.fn() },
    recipeAudienceMember: { count: vi.fn() },
    recipeMemberPortion: { count: vi.fn() },
    recipeIngredientMemberTarget: { count: vi.fn() },
    recipeMemberPreference: { count: vi.fn() },
    $transaction: vi.fn(),
  },
}));

import { prisma } from "./index";

describe("deleteFamilyMember", () => {
  const storageRowFindMany = vi.fn();
  const storageRowDeleteMany = vi.fn();
  const familyMemberDelete = vi.fn();
  const logIngredientFindMany = vi.fn();
  const ingredientDeleteMany = vi.fn();
  const lock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.familyMember.findFirst).mockResolvedValue({
      id: "member-2",
      isSelf: false,
    } as never);
    vi.mocked(prisma.$transaction).mockImplementation(async (callback) =>
      (callback as (tx: unknown) => Promise<unknown>)({
        $queryRaw: lock,
        planBatchStorageRow: {
          findMany: storageRowFindMany,
          deleteMany: storageRowDeleteMany,
        },
        familyMember: { delete: familyMemberDelete },
        logIngredient: { findMany: logIngredientFindMany },
        ingredient: { deleteMany: ingredientDeleteMany },
      }),
    );
    storageRowDeleteMany.mockResolvedValue({ count: 1 });
    familyMemberDelete.mockResolvedValue({});
    logIngredientFindMany.mockResolvedValue([]);
  });

  it("locks the owning user before taking the ingredient snapshot", async () => {
    storageRowFindMany.mockResolvedValue([]);

    await deleteFamilyMember({ userId: "user-1", id: "member-2" });

    expect(lock).toHaveBeenCalledOnce();
    expect(lock.mock.calls[0]![0].join("?")).toBe("SELECT id FROM users WHERE id = ? FOR NO KEY UPDATE");
    expect(lock.mock.calls[0]![1]).toBe("user-1");
    expect(lock.mock.invocationCallOrder[0]).toBeLessThan(logIngredientFindMany.mock.invocationCallOrder[0]!);
  });

  it("cleans up only affected, owned, unreferenced log-only ingredients after the cascade", async () => {
    storageRowFindMany.mockResolvedValue([]);
    logIngredientFindMany.mockResolvedValue([
      { ingredientId: "orphan" },
      { ingredientId: "shared" },
      { ingredientId: null },
    ]);

    await deleteFamilyMember({ userId: "user-1", id: "member-2" });

    expect(logIngredientFindMany).toHaveBeenCalledWith({
      where: { OR: [
        { entry: { familyMemberId: "member-2" } },
        { entryRecipe: { entry: { familyMemberId: "member-2" } } },
      ] },
      select: { ingredientId: true },
    });
    expect(ingredientDeleteMany).toHaveBeenCalledWith({
      where: {
        id: { in: ["orphan", "shared"] },
        userId: "user-1",
        logOnly: true,
        logIngredients: { none: {} },
      },
    });
    expect(logIngredientFindMany.mock.invocationCallOrder[0]).toBeLessThan(familyMemberDelete.mock.invocationCallOrder[0]);
    expect(familyMemberDelete.mock.invocationCallOrder[0]).toBeLessThan(ingredientDeleteMany.mock.invocationCallOrder[0]);
  });

  it("does not attempt ingredient cleanup when the member has no ingredient references", async () => {
    storageRowFindMany.mockResolvedValue([]);
    await deleteFamilyMember({ userId: "user-1", id: "member-2" });
    expect(ingredientDeleteMany).not.toHaveBeenCalled();
  });

  it("propagates cleanup failures from the transaction", async () => {
    storageRowFindMany.mockResolvedValue([]);
    logIngredientFindMany.mockResolvedValue([{ ingredientId: "orphan" }]);
    ingredientDeleteMany.mockRejectedValueOnce(new Error("cleanup failed"));
    await expect(deleteFamilyMember({ userId: "user-1", id: "member-2" })).rejects.toThrow("cleanup failed");
  });

  it("deletes storage rows whose sole audience member is being deleted", async () => {
    storageRowFindMany.mockResolvedValue([
      { id: "sole-row", _count: { audienceMembers: 1 } },
      { id: "shared-row", _count: { audienceMembers: 2 } },
    ]);

    await deleteFamilyMember({ userId: "user-1", id: "member-2" });

    expect(storageRowDeleteMany).toHaveBeenCalledWith({
      where: { id: { in: ["sole-row"] } },
    });
    expect(familyMemberDelete).toHaveBeenCalledWith({
      where: { id: "member-2" },
    });
  });
});

describe("getFamilyMemberRecipeImpact", () => {
  it.each([0, 1])("includes preference-only impact with %i rows", async (count) => {
    vi.mocked(prisma.familyMember.findFirst).mockResolvedValue({ id: "member-2" } as never);
    vi.mocked(prisma.recipeAudienceMember.count).mockResolvedValue(0);
    vi.mocked(prisma.recipeMemberPortion.count).mockResolvedValue(0);
    vi.mocked(prisma.recipeIngredientMemberTarget.count).mockResolvedValue(0);
    vi.mocked(prisma.recipeMemberPreference.count).mockResolvedValue(count);

    await expect(getFamilyMemberRecipeImpact({ userId: "user-1", id: "member-2" }))
      .resolves.toEqual({ hasRecipeImpact: count > 0 });
    expect(prisma.recipeMemberPreference.count).toHaveBeenCalledWith({
      where: { familyMemberId: "member-2", recipe: { userId: "user-1" } },
    });
  });
});
