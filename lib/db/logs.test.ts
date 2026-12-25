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
      log: { findFirst: vi.fn().mockResolvedValue({ planId: "plan", plan: { version: 3 } }) },
      logEntry: { findMany: vi.fn().mockResolvedValueOnce([{ date: new Date("2026-03-17") }, { date: new Date("2026-03-18") }]).mockResolvedValueOnce([]), deleteMany },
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
      logIngredient: { deleteMany: vi.fn(), createMany: vi.fn() },
      logEntryRecipe: {
        deleteMany: vi.fn(),
        create: vi.fn().mockResolvedValue({ id: "entry-recipe-1" }),
        findMany: vi.fn().mockResolvedValue([]),
        findFirst: vi.fn().mockResolvedValue(null),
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

  it("rejects a pool meal this person already logged", async () => {
    const tx = createTx();
    tx.planSlot.findFirst
      .mockResolvedValueOnce({ id: "slot-1", planId: "plan-1" })
      .mockResolvedValueOnce({ id: "slot-1", used: false });
    tx.logEntryRecipe.findFirst.mockResolvedValue({ id: "existing-link" });
    useTx(tx);

    await expect(
      upsertLogSlotForDate("user-1", { ...baseInput, recipeId: "recipe-1", planSlotId: "slot-1" }),
    ).rejects.toThrow("NO_UNUSED_PLAN_SLOT");
    expect(tx.logEntryRecipe.create).not.toHaveBeenCalled();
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
        data: expect.objectContaining({ planSlotId: "slot-oldest", sourceRecipeId: "recipe-1" }),
      }),
    );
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
