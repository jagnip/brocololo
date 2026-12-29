import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  assertPlanSlotAvailableForMemberTx,
  getPlannerPoolItemsForPlan,
  getPlanSlotIdsLinkedToMember,
  reserveNextUnusedPlanSlotTx,
} from "./planner";
import {
  clearLogEntryAssignment,
  placePlannerPoolItemInEntry,
  saveLogMeal,
} from "./logs";

vi.mock("./index", () => ({
  prisma: {
    logEntryRecipe: {
      findMany: vi.fn(),
    },
    plan: {
      findFirst: vi.fn(),
    },
    familyMember: {
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

import { prisma } from "./index";

describe("getPlanSlotIdsLinkedToMember", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns plan slot ids linked to the member's log entries", async () => {
    vi.mocked(prisma.logEntryRecipe.findMany).mockResolvedValue([
      { planSlotId: "slot-1" },
      { planSlotId: "slot-2" },
      { planSlotId: null },
    ] as never);

    const linked = await getPlanSlotIdsLinkedToMember({
      planId: "plan-1",
      familyMemberId: "fm-a",
    });

    expect(linked).toEqual(new Set(["slot-1", "slot-2"]));
    expect(prisma.logEntryRecipe.findMany).toHaveBeenCalledWith({
      where: {
        planSlot: { planId: "plan-1" },
        entry: { familyMemberId: "fm-a" },
      },
      select: { planSlotId: true },
    });
  });
});

describe("assertPlanSlotAvailableForMemberTx", () => {
  const planSlotFindFirst = vi.fn();
  const logEntryRecipeFindFirst = vi.fn();
  const tx = {
    planSlot: { findFirst: planSlotFindFirst },
    logEntryRecipe: { findFirst: logEntryRecipeFindFirst },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when the slot is Manage-skipped (used)", async () => {
    planSlotFindFirst.mockResolvedValue({ id: "slot-1", used: true });

    await expect(
      assertPlanSlotAvailableForMemberTx({
        tx: tx as never,
        planId: "plan-1",
        planSlotId: "slot-1",
        familyMemberId: "fm-a",
      }),
    ).rejects.toThrow("NO_UNUSED_PLAN_SLOT");
  });

  it("throws when this person already logged the slot", async () => {
    planSlotFindFirst.mockResolvedValue({ id: "slot-1", used: false });
    logEntryRecipeFindFirst.mockResolvedValue({ id: "link-1" });

    await expect(
      assertPlanSlotAvailableForMemberTx({
        tx: tx as never,
        planId: "plan-1",
        planSlotId: "slot-1",
        familyMemberId: "fm-a",
      }),
    ).rejects.toThrow("NO_UNUSED_PLAN_SLOT");
  });

  it("passes when the slot is available for this person", async () => {
    planSlotFindFirst.mockResolvedValue({ id: "slot-1", used: false });
    logEntryRecipeFindFirst.mockResolvedValue(null);

    await expect(
      assertPlanSlotAvailableForMemberTx({
        tx: tx as never,
        planId: "plan-1",
        planSlotId: "slot-1",
        familyMemberId: "fm-a",
      }),
    ).resolves.toBeUndefined();
  });
});

describe("reserveNextUnusedPlanSlotTx", () => {
  const logEntryRecipeFindMany = vi.fn();
  const planSlotFindFirst = vi.fn();
  const planSlotUpdateMany = vi.fn();
  const tx = {
    logEntryRecipe: { findMany: logEntryRecipeFindMany },
    planSlot: { findFirst: planSlotFindFirst, updateMany: planSlotUpdateMany },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    logEntryRecipeFindMany.mockResolvedValue([]);
    planSlotUpdateMany.mockResolvedValue({ count: 0 });
  });

  it("returns the first unlinked slot for this person without toggling used", async () => {
    planSlotFindFirst.mockResolvedValue({ id: "slot-2" });

    const result = await reserveNextUnusedPlanSlotTx({
      tx: tx as never,
      planId: "plan-1",
      recipeId: "recipe-1",
      familyMemberId: "fm-a",
    });

    expect(result).toBe("slot-2");
    expect(planSlotUpdateMany).not.toHaveBeenCalled();
    expect(planSlotFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          planId: "plan-1",
          recipeId: "recipe-1",
          used: false,
        }),
      }),
    );
  });

  it("excludes slots already linked to this person", async () => {
    logEntryRecipeFindMany.mockResolvedValue([{ planSlotId: "slot-1" }]);
    planSlotFindFirst.mockResolvedValue({ id: "slot-2" });

    await reserveNextUnusedPlanSlotTx({
      tx: tx as never,
      planId: "plan-1",
      recipeId: "recipe-1",
      familyMemberId: "fm-a",
    });

    expect(planSlotFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: { notIn: ["slot-1"] },
        }),
      }),
    );
  });
});

describe("getPlannerPoolItemsForPlan", () => {
  const slotDate = new Date("2026-03-17T00:00:00.000Z");

  function makePlanSlot(overrides: {
    id: string;
    used?: boolean;
    recipeName?: string;
    /** Family members assigned as eaters (DB audienceMembers → cookingFamilyMemberIds). */
    cookingFamilyMemberIds?: string[];
    customMeal?: {
      name: string;
      ingredients: Array<{
        ingredientId: string;
        unitId: string;
        amount: number;
      }>;
    } | null;
  }) {
    const cookingFamilyMemberIds = overrides.cookingFamilyMemberIds ?? [
      "fm-a",
      "fm-b",
    ];
    return {
      id: overrides.id,
      date: slotDate,
      mealType: "DINNER",
      used: overrides.used ?? false,
      // getPlanById maps audienceMembers → cookingFamilyMemberIds
      audienceMembers: cookingFamilyMemberIds.map((familyMemberId) => ({
        familyMemberId,
      })),
      recipe: overrides.recipeName
        ? {
            id: "recipe-1",
            name: overrides.recipeName,
            servings: 2,
            images: [],
            ingredients: [],
            memberPortions: [],
            audienceMembers: [],
          }
        : null,
      customName: overrides.customMeal?.name ?? null,
      customIngredients: overrides.customMeal?.ingredients ?? [],
      customMeal: null,
      alternatives: [],
    };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.familyMember.findMany).mockResolvedValue([
      { id: "fm-a", isSelf: true },
      { id: "fm-b", isSelf: false },
    ] as never);
  });

  it("hides Manage-skipped slots from everyone", async () => {
    vi.mocked(prisma.plan.findFirst).mockResolvedValue({
      audienceMembers: [{ familyMemberId: "fm-a" }],
      slots: [
        {
          ...makePlanSlot({ id: "slot-skipped", used: true, recipeName: "Pasta" }),
        },
        {
          ...makePlanSlot({ id: "slot-open", recipeName: "Salad" }),
        },
      ],
    } as never);
    vi.mocked(prisma.logEntryRecipe.findMany).mockResolvedValue([]);

    const items = await getPlannerPoolItemsForPlan({
      userId: "user-1",
      planId: "plan-1",
      familyMemberId: "fm-a",
    });

    expect(items.map((item) => item.planSlotId)).toEqual(["slot-open"]);
  });

  it("hides slots already logged by the selected person but not other people", async () => {
    vi.mocked(prisma.plan.findFirst).mockResolvedValue({
      audienceMembers: [{ familyMemberId: "fm-a" }],
      slots: [makePlanSlot({ id: "slot-1", recipeName: "Pasta" })],
    } as never);

    vi.mocked(prisma.logEntryRecipe.findMany)
      .mockResolvedValueOnce([
        {
          id: "entry-recipe-1",
          planSlotId: "slot-1",
          position: 0,
          entryId: "entry-1",
          kind: "RECIPE",
          sourceRecipeId: null,
          customName: null,
        },
      ])
      .mockResolvedValueOnce([]);

    const poolForA = await getPlannerPoolItemsForPlan({
      userId: "user-1",
      planId: "plan-1",
      familyMemberId: "fm-a",
    });
    const poolForB = await getPlannerPoolItemsForPlan({
      userId: "user-1",
      planId: "plan-1",
      familyMemberId: "fm-b",
    });

    expect(poolForA).toHaveLength(0);
    expect(poolForB).toHaveLength(1);
    expect(poolForB[0]?.planSlotId).toBe("slot-1");
  });

  it("removes recipe-picker saves from only the logging member's pool in FIFO order", async () => {
    const links: Array<{ planSlotId: string | null; familyMemberId: string }> = [];
    const slots = ["slot-oldest", "slot-next"];
    const findLinks = vi.fn(async ({ where }: { where: { planSlot: { planId: string }; entry: { familyMemberId: string } } }) =>
      where.planSlot.planId === "plan-1" ? links.filter((link) => link.familyMemberId === where.entry.familyMemberId) : [],
    );
    const tx = {
      $queryRaw: vi.fn(),
      familyMember: { findFirst: vi.fn().mockResolvedValue({ id: "fm-a" }) },
      logEntry: { findMany: vi.fn().mockResolvedValue([{ logId: "log-1" }]), upsert: vi.fn().mockResolvedValue({ id: "entry-1" }) },
      recipe: { findFirst: vi.fn().mockResolvedValue({ id: "recipe-1" }) },
      ingredient: { findMany: vi.fn().mockResolvedValue([]) },
      plan: { findFirst: vi.fn().mockResolvedValue({ id: "plan-1" }) },
      planSlot: { findFirst: vi.fn(async ({ where }: { where: { id?: { notIn: string[] } } }) => {
        const id = slots.find((slot) => !where.id?.notIn.includes(slot));
        return id ? { id } : null;
      }) },
      logEntryRecipe: {
        findMany: findLinks,
        aggregate: vi.fn().mockResolvedValue({ _max: { position: null } }),
        create: vi.fn(async ({ data }: { data: { planSlotId: string | null } }) => {
          links.push({ planSlotId: data.planSlotId, familyMemberId: "fm-a" });
          return { id: `meal-${links.length}` };
        }),
      },
    };
    vi.mocked(prisma.$transaction).mockImplementation(async (callback) => (callback as (client: unknown) => Promise<unknown>)(tx) as never);
    vi.mocked(prisma.logEntryRecipe.findMany).mockImplementation(findLinks as never);
    vi.mocked(prisma.plan.findFirst).mockResolvedValue({
      audienceMembers: [{ familyMemberId: "fm-a" }, { familyMemberId: "fm-b" }],
      slots: slots.map((id) => makePlanSlot({ id, recipeName: "Pasta" })),
    } as never);
    const pool = (familyMemberId: string) => getPlannerPoolItemsForPlan({ userId: "user-1", planId: "plan-1", familyMemberId });
    const meal = { familyMemberId: "fm-a", dateKey: "2026-03-17", mealType: "LUNCH" as const, kind: "RECIPE" as const, sourceRecipeId: "recipe-1", planSlotId: null, customName: null, ingredients: [] };

    expect((await pool("fm-a")).map((item) => item.planSlotId)).toEqual(slots);
    await saveLogMeal("user-1", meal);
    expect(links[0]?.planSlotId).toBe("slot-oldest");
    expect((await pool("fm-a")).map((item) => item.planSlotId)).toEqual(["slot-next"]);
    expect((await pool("fm-b")).map((item) => item.planSlotId)).toEqual(slots);
    await saveLogMeal("user-1", meal);
    expect(links[1]?.planSlotId).toBe("slot-next");
    expect(await pool("fm-a")).toEqual([]);
    expect((await pool("fm-b")).map((item) => item.planSlotId)).toEqual(slots);
  });

  it("hides slots the selected person is not assigned to eat", async () => {
    vi.mocked(prisma.plan.findFirst).mockResolvedValue({
      audienceMembers: [{ familyMemberId: "fm-a" }, { familyMemberId: "fm-b" }],
      slots: [
        makePlanSlot({
          id: "slot-a-only",
          recipeName: "Toast",
          cookingFamilyMemberIds: ["fm-a"],
        }),
        makePlanSlot({
          id: "slot-b-only",
          recipeName: "Soup",
          cookingFamilyMemberIds: ["fm-b"],
        }),
      ],
    } as never);
    vi.mocked(prisma.logEntryRecipe.findMany).mockResolvedValue([]);

    const poolForA = await getPlannerPoolItemsForPlan({
      userId: "user-1",
      planId: "plan-1",
      familyMemberId: "fm-a",
    });

    expect(poolForA.map((item) => item.planSlotId)).toEqual(["slot-a-only"]);
  });

  it("equal-splits custom meal ingredient amounts across assigned eaters", async () => {
    vi.mocked(prisma.plan.findFirst).mockResolvedValue({
      audienceMembers: [{ familyMemberId: "fm-a" }, { familyMemberId: "fm-b" }],
      slots: [
        makePlanSlot({
          id: "slot-custom",
          cookingFamilyMemberIds: ["fm-a", "fm-b"],
          customMeal: {
            name: "Leftovers",
            ingredients: [
              {
                ingredientId: "ing-milk",
                unitId: "unit-ml",
                amount: 240,
              },
            ],
          },
        }),
      ],
    } as never);
    vi.mocked(prisma.logEntryRecipe.findMany).mockResolvedValue([]);

    const poolForA = await getPlannerPoolItemsForPlan({
      userId: "user-1",
      planId: "plan-1",
      familyMemberId: "fm-a",
    });

    expect(poolForA).toHaveLength(1);
    expect(poolForA[0]?.ingredients).toEqual([
      {
        ingredientId: "ing-milk",
        unitId: "unit-ml",
        amount: 120,
      },
    ]);
  });
});

describe("placePlannerPoolItemInEntry", () => {
  const logFindFirst = vi.fn();
  const logEntryFindFirst = vi.fn();
  const planSlotFindFirst = vi.fn();
  const logEntryRecipeFindFirst = vi.fn();
  const logIngredientDeleteMany = vi.fn();
  const logEntryRecipeDeleteMany = vi.fn();
  const logEntryRecipeCreate = vi.fn();
  const logIngredientCreateMany = vi.fn();
  const ingredientFindMany = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.$transaction).mockImplementation(async (callback) =>
      callback({
        $queryRaw: vi.fn(),
        log: { findFirst: logFindFirst },
        recipe: { findFirst: vi.fn().mockResolvedValue({ id: "recipe-1" }) },
        logEntry: { findFirst: logEntryFindFirst },
        planSlot: { findFirst: planSlotFindFirst },
        logEntryRecipe: {
          findFirst: logEntryRecipeFindFirst,
          aggregate: vi.fn().mockResolvedValue({ _max: { position: 2 } }),
          deleteMany: logEntryRecipeDeleteMany,
          create: logEntryRecipeCreate,
        },
        logIngredient: {
          deleteMany: logIngredientDeleteMany,
          createMany: logIngredientCreateMany,
        },
        ingredient: { findMany: ingredientFindMany },
      } as never),
    );

    logFindFirst.mockResolvedValue({ id: "log-1", planId: "plan-1" });
    logEntryFindFirst.mockResolvedValue({ id: "entry-a" });
    planSlotFindFirst.mockResolvedValue({ id: "slot-1", used: false, recipeId: "recipe-1", customName: null });
    logEntryRecipeFindFirst.mockResolvedValue(null);
    logEntryRecipeCreate.mockResolvedValue({ id: "er-1" });
    logIngredientDeleteMany.mockResolvedValue({ count: 0 });
    logEntryRecipeDeleteMany.mockResolvedValue({ count: 0 });
    logIngredientCreateMany.mockResolvedValue({ count: 0 });
    ingredientFindMany.mockResolvedValue([]);
  });

  it("links the plan slot without toggling global used", async () => {
    await placePlannerPoolItemInEntry("user-1", {
      logId: "log-1",
      familyMemberId: "fm-a",
      entryId: "entry-a",
      sourceRecipeId: "recipe-1",
      planSlotId: "slot-1",
      ingredients: [],
    });

    expect(logEntryRecipeCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          planSlotId: "slot-1",
          entryId: "entry-a",
          position: 3,
        }),
      }),
    );
    expect(logEntryRecipeDeleteMany).not.toHaveBeenCalled();
    expect(logIngredientDeleteMany).not.toHaveBeenCalled();
  });
});

describe("clearLogEntryAssignment", () => {
  const logFindFirst = vi.fn();
  const logEntryFindFirst = vi.fn();
  const logIngredientDeleteMany = vi.fn();
  const logEntryRecipeDeleteMany = vi.fn();
  const planSlotUpdateMany = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.$transaction).mockImplementation(async (callback) =>
      callback({
        $queryRaw: vi.fn(),
        log: { findFirst: logFindFirst },
        logEntry: { findFirst: logEntryFindFirst },
        logIngredient: { findMany: vi.fn().mockResolvedValue([]), deleteMany: logIngredientDeleteMany },
        logEntryRecipe: { deleteMany: logEntryRecipeDeleteMany },
        planSlot: { updateMany: planSlotUpdateMany },
      } as never),
    );

    logFindFirst.mockResolvedValue({ id: "log-1" });
    logEntryFindFirst.mockResolvedValue({ id: "entry-a" });
    logIngredientDeleteMany.mockResolvedValue({ count: 0 });
    logEntryRecipeDeleteMany.mockResolvedValue({ count: 1 });
  });

  it("clears the log entry without resetting global plan slot used", async () => {
    await clearLogEntryAssignment("user-1", {
      logId: "log-1",
      familyMemberId: "fm-a",
      entryId: "entry-a",
    });

    expect(logEntryRecipeDeleteMany).toHaveBeenCalled();
    expect(planSlotUpdateMany).not.toHaveBeenCalled();
  });
});
