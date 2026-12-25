import { beforeEach, describe, expect, it, vi } from "vitest";
import { LogMealType, PlannerMealType } from "@/src/generated/client";
import { createBaselineLogTx, generateBaselineLogForPlan } from "./planner";
import type { SlotInputType } from "@/types/planner";
import { prisma } from "./index";

vi.mock("./index", () => ({ prisma: { $transaction: vi.fn(), log: { findUnique: vi.fn() } } }));

describe("createBaselineLogTx snack provisioning", () => {
  const logCreateMock = vi.fn();
  const familyMemberFindManyMock = vi.fn();
  const logEntryCreateMock = vi.fn();
  const logEntryUpsertMock = vi.fn();

  const tx = {
    log: { create: logCreateMock },
    familyMember: { findMany: familyMemberFindManyMock },
    logEntry: { create: logEntryCreateMock, upsert: logEntryUpsertMock },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    logCreateMock.mockResolvedValue({ id: "log-1" });
    familyMemberFindManyMock.mockResolvedValue([{ id: "fm-1" }]);
    logEntryCreateMock.mockResolvedValue({});
    logEntryUpsertMock.mockResolvedValue({});
  });

  function makeSlot(date: string, mealType: PlannerMealType): SlotInputType {
    return {
      date: new Date(`${date}T00:00:00.000Z`),
      mealType,
      recipe: null,
      customMeal: null,
      alternatives: [],
      cookingFamilyMemberIds: ["fm-1"],
      used: false,
    };
  }

  it("upserts one SNACK entry per unique plan date per cooking member", async () => {
    const slots = [
      makeSlot("2026-03-17", PlannerMealType.BREAKFAST),
      makeSlot("2026-03-17", PlannerMealType.LUNCH),
      makeSlot("2026-03-18", PlannerMealType.DINNER),
    ];

    await createBaselineLogTx(tx as never, "user-1", "plan-1", slots);

    const snackUpserts = logEntryUpsertMock.mock.calls.filter(
      ([args]) => args.create.mealType === LogMealType.SNACK,
    );
    expect(snackUpserts).toHaveLength(2);
    expect(snackUpserts.map(([args]) => args.create.date.toISOString().slice(0, 10))).toEqual(
      expect.arrayContaining(["2026-03-17", "2026-03-18"]),
    );
  });

  it("creates snack rows for each cooking family member", async () => {
    familyMemberFindManyMock.mockResolvedValue([{ id: "fm-1" }, { id: "fm-2" }]);

    await createBaselineLogTx(tx as never, "user-1", "plan-1", [
      makeSlot("2026-03-17", PlannerMealType.BREAKFAST),
    ]);

    const snackUpserts = logEntryUpsertMock.mock.calls.filter(
      ([args]) => args.create.mealType === LogMealType.SNACK,
    );
    expect(snackUpserts).toHaveLength(2);
    expect(snackUpserts.map(([args]) => args.create.familyMemberId)).toEqual(
      expect.arrayContaining(["fm-1", "fm-2"]),
    );
  });

  it("creates meal log entries only for people included on each slot", async () => {
    familyMemberFindManyMock.mockResolvedValue([{ id: "fm-1" }, { id: "fm-2" }]);

    await createBaselineLogTx(tx as never, "user-1", "plan-1", [
      {
        ...makeSlot("2026-03-17", PlannerMealType.BREAKFAST),
        cookingFamilyMemberIds: ["fm-1"],
      },
      {
        ...makeSlot("2026-03-17", PlannerMealType.LUNCH),
        cookingFamilyMemberIds: ["fm-2"],
      },
    ]);

    const mealCreates = logEntryCreateMock.mock.calls.map(([args]) => args.data);
    expect(mealCreates).toHaveLength(2);
    expect(mealCreates).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          familyMemberId: "fm-1",
          mealType: PlannerMealType.BREAKFAST,
        }),
        expect.objectContaining({
          familyMemberId: "fm-2",
          mealType: PlannerMealType.LUNCH,
        }),
      ]),
    );
  });
});

describe("generateBaselineLogForPlan", () => {
  const date = new Date("2026-03-17T00:00:00.000Z");
  const lock = vi.fn();
  const findPlan = vi.fn();
  const findEntries = vi.fn();
  const createLog = vi.fn();
  const tx = {
    $queryRaw: lock, plan: { findFirst: findPlan }, log: { create: createLog },
    logEntry: { findMany: findEntries, create: vi.fn(), upsert: vi.fn() },
    familyMember: { findMany: vi.fn() },
  };

  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(prisma.$transaction).mockImplementation(async (callback) =>
      (callback as (tx: unknown) => Promise<unknown>)(tx));
    findPlan.mockResolvedValue({ log: null, slots: [{ date, mealType: PlannerMealType.DINNER, audienceMembers: [{ familyMemberId: "fm-1" }] }] });
    findEntries.mockResolvedValue([]);
    createLog.mockResolvedValue({ id: "log-1" });
    tx.familyMember.findMany.mockResolvedValue([{ id: "fm-1" }]);
  });

  it("rejects dates occupied by any owned log before creating a baseline", async () => {
    findEntries.mockResolvedValue([{ date }, { date }]);
    expect(await generateBaselineLogForPlan("user-1", "plan-1")).toEqual({ type: "date_conflict", dates: ["2026-03-17"] });
    expect(findEntries).toHaveBeenCalledWith({ where: { log: { userId: "user-1" }, date: { in: [date] } }, select: { date: true } });
    expect(createLog).not.toHaveBeenCalled();
    expect(lock.mock.invocationCallOrder[0]).toBeLessThan(findPlan.mock.invocationCallOrder[0]!);
    expect(lock.mock.invocationCallOrder[0]).toBeLessThan(findEntries.mock.invocationCallOrder[0]!);
  });

  it("returns an existing log before checking collisions", async () => {
    findPlan.mockResolvedValue({ log: { id: "existing" }, slots: [] });
    expect(await generateBaselineLogForPlan("user-1", "plan-1")).toEqual({ type: "already_exists", logId: "existing" });
    expect(findEntries).not.toHaveBeenCalled();
  });

  it("creates a baseline from the locked plan when dates are free", async () => {
    expect(await generateBaselineLogForPlan("user-1", "plan-1")).toEqual({ type: "success", logId: "log-1" });
    expect(tx.logEntry.create).toHaveBeenCalledWith({ data: { logId: "log-1", date, mealType: LogMealType.DINNER, familyMemberId: "fm-1" } });
  });
});
