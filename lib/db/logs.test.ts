import { describe, expect, it, vi, beforeEach } from "vitest";
import { LogMealType } from "@/src/generated/client";
import {
  ensureSnackLogEntriesForMember,
  appendNextLogDay,
  removeLogDay,
  findLogContainingDate,
  clearLogSlotForDate,
  replaceMealSlotWithRecipe,
  upsertLogSlotForDate,
  moveLogSlot,
  type LogListEntry,
} from "./logs";

vi.mock("./index", () => ({
  prisma: {
    logEntry: {
      findMany: vi.fn(),
      upsert: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

import { prisma } from "./index";

describe("moveLogSlot", () => {
  const input = { sourceEntryId: "source", familyMemberId: "member", date: "2026-03-17", targetMealType: LogMealType.LUNCH };

  function setup(planId: string | null = "plan") {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      logEntry: {
        findFirst: vi.fn().mockResolvedValueOnce({ id: "source", logId: "log", mealType: LogMealType.BREAKFAST, log: { planId } }).mockResolvedValueOnce({ id: "target" }),
        create: vi.fn().mockResolvedValue({ id: "new-target" }),
      },
      logEntryRecipe: {
        findMany: vi.fn().mockResolvedValue([{ id: "recipe-a", entryId: "source" }, { id: "recipe-b", entryId: "target" }]),
        updateMany: vi.fn(),
      },
      logIngredient: {
        findMany: vi.fn().mockResolvedValue([{ id: "ingredient-a", entryId: "source" }, { id: "ingredient-b", entryId: "target" }]),
        updateMany: vi.fn(),
      },
    };
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) =>
      (callback as (tx: unknown) => Promise<unknown>)(tx),
    );
    return tx;
  }

  it("swaps all recipe and ingredient rows without changing their links", async () => {
    const tx = setup();
    await expect(moveLogSlot("user", { ...input, targetEntryId: "target" })).resolves.toEqual({ logId: "log", targetEntryId: "target" });
    expect(tx.logEntry.findFirst).toHaveBeenNthCalledWith(1, expect.objectContaining({ where: expect.objectContaining({ date: new Date("2026-03-17"), familyMember: { userId: "user" }, log: { userId: "user" } }) }));
    expect(tx.logEntryRecipe.updateMany).toHaveBeenNthCalledWith(1, { where: { id: { in: ["recipe-a"] } }, data: { entryId: "target" } });
    expect(tx.logEntryRecipe.updateMany).toHaveBeenNthCalledWith(2, { where: { id: { in: ["recipe-b"] } }, data: { entryId: "source" } });
    expect(tx.logIngredient.updateMany).toHaveBeenNthCalledWith(1, { where: { id: { in: ["ingredient-a"] } }, data: { entryId: "target" } });
    expect(tx.logIngredient.updateMany).toHaveBeenNthCalledWith(2, { where: { id: { in: ["ingredient-b"] } }, data: { entryId: "source" } });
    expect(prisma.$transaction).toHaveBeenLastCalledWith(expect.any(Function), { isolationLevel: "Serializable" });
  });

  it.each([null, "plan"])("creates a missing target for log plan %s", async (planId) => {
    const tx = setup(planId);
    tx.logEntry.findFirst.mockReset().mockResolvedValueOnce({ id: "source", logId: "log", mealType: LogMealType.BREAKFAST, log: { planId } }).mockResolvedValueOnce(null);
    await expect(moveLogSlot("user", input)).resolves.toEqual({ logId: "log", targetEntryId: "new-target" });
    expect(tx.logEntry.create).toHaveBeenCalledWith({ data: { logId: "log", date: new Date("2026-03-17"), familyMemberId: "member", mealType: LogMealType.LUNCH }, select: { id: true } });
    expect(tx.logEntryRecipe.updateMany).toHaveBeenNthCalledWith(1, { where: { id: { in: ["recipe-a"] } }, data: { entryId: "new-target" } });
    expect(tx.logIngredient.updateMany).toHaveBeenNthCalledWith(1, { where: { id: { in: ["ingredient-a"] } }, data: { entryId: "new-target" } });
  });

  it("rejects unauthorized sources and stale targets before changing contents", async () => {
    const unauthorized = setup();
    unauthorized.logEntry.findFirst.mockReset().mockResolvedValueOnce(null);
    await expect(moveLogSlot("user", input)).rejects.toThrow("LOG_ENTRY_NOT_FOUND");
    const stale = setup();
    await expect(moveLogSlot("user", { ...input, targetEntryId: "other" })).rejects.toThrow("TARGET_LOG_ENTRY_NOT_FOUND");
    expect(stale.logIngredient.updateMany).not.toHaveBeenCalled();
    const missing = setup();
    missing.logEntry.findFirst.mockReset().mockResolvedValueOnce({ id: "source", logId: "log", mealType: LogMealType.BREAKFAST }).mockResolvedValueOnce(null);
    await expect(moveLogSlot("user", { ...input, targetEntryId: "target" })).rejects.toThrow("TARGET_LOG_ENTRY_NOT_FOUND");
    expect(missing.logEntry.create).not.toHaveBeenCalled();
  });
});

function mockLog(
  id: string,
  start: string,
  end: string,
): LogListEntry {
  return {
    id,
    createdAt: new Date(),
    plan: {
      id: `plan-${id}`,
      startDate: new Date(`${start}T12:00:00.000Z`),
      endDate: new Date(`${end}T12:00:00.000Z`),
    },
  };
}

describe("findLogContainingDate", () => {
  it("returns the log whose plan range contains the date", () => {
    const logs = [
      mockLog("newest", "2026-04-01", "2026-04-07"),
      mockLog("active", "2026-03-10", "2026-03-16"),
    ];
    const found = findLogContainingDate(logs, new Date("2026-03-12T00:00:00.000Z"));
    expect(found?.id).toBe("active");
  });

  it("returns undefined when no plan contains the date", () => {
    const logs = [mockLog("a", "2026-01-01", "2026-01-07")];
    const found = findLogContainingDate(logs, new Date("2026-06-01T00:00:00.000Z"));
    expect(found).toBeUndefined();
  });

  it("treats start and end dates as inclusive", () => {
    const logs = [mockLog("active", "2026-03-10", "2026-03-16")];

    const startBoundary = findLogContainingDate(
      logs,
      new Date("2026-03-10T00:00:00.000Z"),
    );
    const endBoundary = findLogContainingDate(
      logs,
      new Date("2026-03-16T23:59:59.999Z"),
    );

    expect(startBoundary?.id).toBe("active");
    expect(endBoundary?.id).toBe("active");
  });
});

describe("log day plan versions", () => {
  it("claims the observed version before appending slots and rejects stale claims", async () => {
    const updateMany = vi.fn().mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    const createMany = vi.fn();
    const tx = {
      log: { findFirst: vi.fn().mockResolvedValue({ id: "log", plan: { id: "plan", endDate: new Date("2026-03-17"), version: 2 } }) },
      logEntry: { findFirst: vi.fn().mockResolvedValue(null), findMany: vi.fn().mockResolvedValue([]) },
      plan: { updateMany, update: vi.fn() },
      planSlot: { createMany, findMany: vi.fn().mockResolvedValue([]) },
      familyMember: { findMany: vi.fn().mockResolvedValue([]) },
    };
    vi.mocked(prisma.$transaction).mockImplementation(async (callback) =>
      (callback as (tx: unknown) => Promise<unknown>)(tx),
    );
    await appendNextLogDay({ userId: "user", logId: "log" });
    expect(updateMany).toHaveBeenCalledWith({ where: { id: "plan", userId: "user", version: 2 }, data: { version: { increment: 1 } } });
    expect(updateMany.mock.invocationCallOrder[0]).toBeLessThan(createMany.mock.invocationCallOrder[0]);
    await expect(appendNextLogDay({ userId: "user", logId: "log" })).rejects.toThrow("PLAN_VERSION_CONFLICT");
    expect(createMany).toHaveBeenCalledTimes(1);
  });

  it("does not delete a day when the plan version changed", async () => {
    const deleteMany = vi.fn();
    const tx = {
      $queryRaw: vi.fn(),
      log: { findFirst: vi.fn().mockResolvedValue({ planId: "plan", plan: { version: 3 } }) },
      logEntry: { findMany: vi.fn().mockResolvedValueOnce([{ date: new Date("2026-03-17") }, { date: new Date("2026-03-18") }]).mockResolvedValueOnce([]), deleteMany },
      logPresetConsumption: { count: vi.fn().mockResolvedValue(0), deleteMany: vi.fn() },
      planSlot: { count: vi.fn().mockResolvedValue(0), deleteMany: vi.fn() },
      plan: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
    };
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (callback) =>
      (callback as (tx: unknown) => Promise<unknown>)(tx),
    );
    await expect(removeLogDay({ userId: "user", logId: "log", dateKey: "2026-03-17" })).rejects.toThrow("PLAN_VERSION_CONFLICT");
    expect(deleteMany).not.toHaveBeenCalled();
  });
});

describe("ensureSnackLogEntriesForMember", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.logEntry.upsert).mockResolvedValue({
      id: "entry-snack",
      logId: "log-1",
      date: new Date("2026-03-17T00:00:00.000Z"),
      mealType: LogMealType.SNACK,
      familyMemberId: "fm-1",
    });
  });

  it("upserts one snack row per distinct day with any member entry", async () => {
    vi.mocked(prisma.logEntry.findMany).mockResolvedValue([
      {
        id: "entry-1",
        logId: "log-1",
        date: new Date("2026-03-17T00:00:00.000Z"),
        mealType: LogMealType.BREAKFAST,
        familyMemberId: "fm-1",
      },
      {
        id: "entry-2",
        logId: "log-1",
        date: new Date("2026-03-17T00:00:00.000Z"),
        mealType: LogMealType.LUNCH,
        familyMemberId: "fm-1",
      },
      {
        id: "entry-3",
        logId: "log-1",
        date: new Date("2026-03-18T00:00:00.000Z"),
        mealType: LogMealType.DINNER,
        familyMemberId: "fm-1",
      },
    ]);

    await ensureSnackLogEntriesForMember("log-1", "fm-1");

    expect(prisma.logEntry.upsert).toHaveBeenCalledTimes(2);
    expect(prisma.logEntry.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          logId_date_mealType_familyMemberId: {
            logId: "log-1",
            date: new Date("2026-03-17T00:00:00.000Z"),
            mealType: LogMealType.SNACK,
            familyMemberId: "fm-1",
          },
        },
      }),
    );
  });
});

describe("upsertLogSlotForDate plan tracking", () => {
  function createTx() {
    return {
      $queryRaw: vi.fn().mockResolvedValue([]),
      familyMember: { findFirst: vi.fn().mockResolvedValue({ id: "fm-1" }) },
      recipe: { findFirst: vi.fn().mockResolvedValue({ id: "recipe-1" }) },
      ingredient: { findMany: vi.fn().mockResolvedValue([]) },
      logEntry: {
        findMany: vi.fn().mockResolvedValue([]),
        findFirst: vi.fn().mockResolvedValue({ id: "entry-1" }),
        upsert: vi.fn().mockResolvedValue({ id: "entry-1" }),
      },
      log: {
        findFirst: vi.fn().mockResolvedValue({ id: "journal-1" }),
        create: vi.fn(),
      },
      logIngredient: { findMany: vi.fn().mockResolvedValue([]), deleteMany: vi.fn(), createMany: vi.fn() },
      logEntryRecipe: {
        deleteMany: vi.fn(),
        create: vi.fn().mockResolvedValue({ id: "entry-recipe-1" }),
        findMany: vi.fn().mockResolvedValue([]),
        findFirst: vi.fn().mockResolvedValue(null),
        aggregate: vi.fn().mockResolvedValue({ _max: { position: 2 } }),
      },
      plan: { findFirst: vi.fn().mockResolvedValue({ id: "plan-1" }) },
      planSlot: { findFirst: vi.fn() },
    };
  }

  function useTx(tx: ReturnType<typeof createTx>) {
    vi.mocked(prisma.$transaction).mockImplementation(
      ((write: (client: unknown) => unknown) => write(tx)) as never,
    );
  }

  const baseInput = {
    familyMemberId: "fm-1",
    dateKey: "2026-03-17",
    mealType: LogMealType.LUNCH,
    planIdeaCustomName: null,
    planSlotId: null,
    ingredients: [],
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("consumes the oldest unused matching meal from the plan covering the date", async () => {
    const tx = createTx();
    tx.planSlot.findFirst.mockResolvedValue({ id: "slot-oldest" });
    useTx(tx);

    await upsertLogSlotForDate("user-1", { ...baseInput, recipeId: "recipe-1" });

    expect(tx.planSlot.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ planId: "plan-1", recipeId: "recipe-1", used: false }),
      }),
    );
    expect(tx.logEntryRecipe.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ planSlotId: "slot-oldest", sourceRecipeId: "recipe-1" }),
      }),
    );
  });

  it("refuses to overwrite an occupied slot through the legacy editor", async () => {
    const tx = createTx();
    tx.planSlot.findFirst
      .mockResolvedValueOnce({ id: "slot-1", planId: "plan-1" })
      .mockResolvedValueOnce({ id: "slot-1", used: false });
    tx.logEntryRecipe.findFirst.mockResolvedValue({ id: "existing-link" });
    useTx(tx);

    await expect(
      upsertLogSlotForDate("user-1", { ...baseInput, recipeId: "recipe-1", planSlotId: "slot-1" }),
    ).rejects.toThrow("LOG_SLOT_NOT_EMPTY");
    expect(tx.logEntryRecipe.create).not.toHaveBeenCalled();
    expect(tx.logEntryRecipe.deleteMany).not.toHaveBeenCalled();
    expect(tx.logIngredient.deleteMany).not.toHaveBeenCalled();
  });

  it("recipe-page logging also consumes the oldest unused planned meal", async () => {
    const tx = createTx();
    tx.planSlot.findFirst.mockResolvedValue({ id: "slot-oldest" });
    useTx(tx);

    await replaceMealSlotWithRecipe("user-1", {
      recipeId: "recipe-1",
      familyMemberId: "fm-1",
      date: new Date("2026-03-17T00:00:00.000Z"),
      mealType: LogMealType.LUNCH,
      ingredients: [],
    } as never);

    expect(tx.logEntryRecipe.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ planSlotId: "slot-oldest", sourceRecipeId: "recipe-1", position: 3 }),
      }),
    );
    expect(tx.logEntryRecipe.deleteMany).not.toHaveBeenCalled();
    expect(tx.logIngredient.deleteMany).not.toHaveBeenCalled();
  });

  it("clearing a slot by date removes its recipe links so the planned meal returns to the pool", async () => {
    const tx = createTx();
    useTx(tx);

    await clearLogSlotForDate("user-1", {
      familyMemberId: "fm-1",
      dateKey: "2026-03-17",
      mealType: LogMealType.LUNCH,
    });

    expect(tx.logEntry.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ familyMemberId: "fm-1", mealType: LogMealType.LUNCH, log: { userId: "user-1" } }),
      }),
    );
    expect(tx.logEntryRecipe.deleteMany).toHaveBeenCalledWith({ where: { entryId: "entry-1" } });
    expect(tx.logIngredient.deleteMany).toHaveBeenCalledWith({ where: { entryId: "entry-1" } });
  });

  it("clearing a slot with no entry does nothing", async () => {
    const tx = createTx();
    tx.logEntry.findFirst.mockResolvedValue(null);
    useTx(tx);

    await clearLogSlotForDate("user-1", {
      familyMemberId: "fm-1",
      dateKey: "2026-03-17",
      mealType: LogMealType.LUNCH,
    });

    expect(tx.logEntryRecipe.deleteMany).not.toHaveBeenCalled();
  });

  it("does not link meals when no plan covers the date", async () => {
    const tx = createTx();
    tx.plan.findFirst.mockResolvedValue(null);
    useTx(tx);

    await upsertLogSlotForDate("user-1", { ...baseInput, recipeId: "recipe-1" });

    expect(tx.planSlot.findFirst).not.toHaveBeenCalled();
    expect(tx.logEntryRecipe.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ planSlotId: undefined }) }),
    );
  });
});
