import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  appendNextLogDay,
  clearLogEntryAssignment,
  deleteLogById,
  getLogs,
  moveLogSlot,
  placePlannerPoolItemInEntry,
  removeLogDay,
  replaceMealSlotWithRecipe,
  updateLogRecipeIngredients,
  upsertLogSlot,
  saveLogMeal,
} from "@/lib/db/logs";
import {
  addRecipeToLogAction,
  appendNextLogDayAction,
  clearLogEntryAssignmentAction,
  deleteLogAction,
  moveLogSlotAction,
  placePlannerPoolItemAction,
  removeLogDayAction,
  updateLogRecipeIngredientsAction,
  upsertLogSlotAction,
  saveLogMealAction,
} from "./log-actions";
import { revalidatePath } from "next/cache";

vi.mock("@/lib/db/logs", () => ({
  updateLogRecipeIngredients: vi.fn(),
  replaceMealSlotWithRecipe: vi.fn(),
  upsertLogSlot: vi.fn(),
  placePlannerPoolItemInEntry: vi.fn(),
  clearLogEntryAssignment: vi.fn(),
  appendNextLogDay: vi.fn(),
  removeLogDay: vi.fn(),
  deleteLogById: vi.fn(),
  getLogs: vi.fn(),
  moveLogSlot: vi.fn(),
  saveLogMeal: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  requireUser: vi.fn().mockResolvedValue({
    id: "user-test",
    clerkId: "clerk-test",
    email: null,
  }),
}));

describe("saveLogMealAction", () => {
  it("validates rows and revalidates after an authenticated save", async () => {
    vi.clearAllMocks();
    const input = { familyMemberId: "member", dateKey: "2026-03-17", mealType: "LUNCH" as const, kind: "CUSTOM" as const, sourceRecipeId: null, planSlotId: null, customName: "Lunch", ingredients: [] };
    expect((await saveLogMealAction({ ...input, ingredients: [{ ingredientId: "i", unitId: "g", amount: 0 }] })).type).toBe("error");
    expect(saveLogMeal).not.toHaveBeenCalled();
    vi.mocked(saveLogMeal).mockResolvedValueOnce({ logId: "log", entryId: "entry", mealId: "meal" });
    expect(await saveLogMealAction(input)).toEqual({ type: "success", logId: "log", entryId: "entry", mealId: "meal" });
    expect(saveLogMeal).toHaveBeenCalledWith("user-test", input);
    expect(revalidatePath).toHaveBeenCalledWith("/log");
  });
});

describe("moveLogSlotAction", () => {
  it("validates calendar dates and delegates authenticated moves", async () => {
    const input = { sourceEntryId: "source", familyMemberId: "member", date: "2026-03-17", targetMealType: "LUNCH" as const };
    vi.mocked(moveLogSlot).mockResolvedValueOnce({ logId: "log", targetEntryId: "target" });
    expect((await moveLogSlotAction({ ...input, date: "2026-02-30" })).type).toBe("error");
    expect(await moveLogSlotAction(input)).toEqual({ type: "success", logId: "log", targetEntryId: "target" });
    expect(moveLogSlot).toHaveBeenCalledWith("user-test", input);
  });
});

describe("updateLogRecipeIngredientsAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns validation error for invalid input", async () => {
    const result = await updateLogRecipeIngredientsAction({
      logId: "",
      person: "PRIMARY",
      entryId: "entry-1",
      entryRecipeId: "entry-recipe-1",
      ingredients: [],
    } as never);

    expect(result.type).toBe("error");
    expect(updateLogRecipeIngredients).not.toHaveBeenCalled();
  });

  it("updates recipe ingredients and returns success", async () => {
    vi.mocked(updateLogRecipeIngredients).mockResolvedValue(undefined);

    const result = await updateLogRecipeIngredientsAction({
      logId: "log-1",
      familyMemberId: "member-1",
      entryId: "entry-1",
      entryRecipeId: "entry-recipe-1",
      ingredients: [{ ingredientId: "ing-1", unitId: "unit-g", amount: 120 }],
    });

    expect(result).toEqual({ type: "success" });
    expect(updateLogRecipeIngredients).toHaveBeenCalledWith("user-test", {
      logId: "log-1",
      familyMemberId: "member-1",
      entryId: "entry-1",
      entryRecipeId: "entry-recipe-1",
      ingredients: [{ ingredientId: "ing-1", unitId: "unit-g", amount: 120 }],
    });
  });
});

describe("addRecipeToLogAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns validation error for invalid input", async () => {
    const result = await addRecipeToLogAction({
      recipeId: "",
      person: "PRIMARY",
      date: "invalid-date",
      mealType: "DINNER",
      ingredients: [],
    } as never);

    expect(result.type).toBe("error");
    expect(replaceMealSlotWithRecipe).not.toHaveBeenCalled();
  });

  it("adds recipe to log and returns success", async () => {
    vi.mocked(replaceMealSlotWithRecipe).mockResolvedValue({
      logId: "log-1",
    });

    const result = await addRecipeToLogAction({
      recipeId: "recipe-1",
      familyMemberId: "member-1",
      date: "2026-03-19",
      mealType: "DINNER",
      ingredients: [{ ingredientId: "ing-1", unitId: "unit-g", amount: 120 }],
    });

    expect(result).toEqual({ type: "success" });
    expect(replaceMealSlotWithRecipe).toHaveBeenCalledWith("user-test", {
      recipeId: "recipe-1",
      familyMemberId: "member-1",
      date: new Date("2026-03-19"),
      mealType: "DINNER",
      ingredients: [{ ingredientId: "ing-1", unitId: "unit-g", amount: 120 }],
    });
  });

  it("maps LOG_DATE_NOT_GENERATED to a clear user-facing error", async () => {
    // Explicit domain error helps callers distinguish invalid date selection from generic failures.
    vi.mocked(replaceMealSlotWithRecipe).mockRejectedValue(
      new Error("LOG_DATE_NOT_GENERATED"),
    );

    const result = await addRecipeToLogAction({
      recipeId: "recipe-1",
      familyMemberId: "member-1",
      date: "2026-03-19",
      mealType: "DINNER",
      ingredients: [{ ingredientId: "ing-1", unitId: "unit-g", amount: 120 }],
    });

    expect(result).toEqual({
      type: "error",
      message: "Selected date is outside generated logs.",
    });
  });
});

describe("upsertLogSlotAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns validation error for invalid input", async () => {
    const result = await upsertLogSlotAction({
      logId: "",
      person: "PRIMARY",
      entryId: "entry-1",
      recipeId: null,
      ingredients: [],
    } as never);

    expect(result.type).toBe("error");
    expect(upsertLogSlot).not.toHaveBeenCalled();
  });

  it("upserts custom slot with recipeId null", async () => {
    vi.mocked(upsertLogSlot).mockResolvedValue(undefined);

    const result = await upsertLogSlotAction({
      logId: "log-1",
      familyMemberId: "member-1",
      entryId: "entry-1",
      recipeId: null,
      planIdeaCustomName: null,
      planSlotId: null,
      ingredients: [{ ingredientId: "ing-1", unitId: "unit-g", amount: 120 }],
    });

    expect(result).toEqual({ type: "success" });
    expect(upsertLogSlot).toHaveBeenCalledWith("user-test", {
      logId: "log-1",
      familyMemberId: "member-1",
      entryId: "entry-1",
      recipeId: null,
      planIdeaCustomName: null,
      planSlotId: null,
      ingredients: [{ ingredientId: "ing-1", unitId: "unit-g", amount: 120 }],
    });
  });

  it("upserts plan idea meal selection", async () => {
    vi.mocked(upsertLogSlot).mockResolvedValue(undefined);

    const result = await upsertLogSlotAction({
      logId: "log-1",
      familyMemberId: "member-1",
      entryId: "entry-1",
      recipeId: null,
      planIdeaCustomName: "Pasta from insta",
      planSlotId: "slot-1",
      ingredients: [{ ingredientId: "ing-1", unitId: "unit-g", amount: 120 }],
    });

    expect(result).toEqual({ type: "success" });
    expect(upsertLogSlot).toHaveBeenCalledWith("user-test", {
      logId: "log-1",
      familyMemberId: "member-1",
      entryId: "entry-1",
      recipeId: null,
      planIdeaCustomName: "Pasta from insta",
      planSlotId: "slot-1",
      ingredients: [{ ingredientId: "ing-1", unitId: "unit-g", amount: 120 }],
    });
  });
});

describe("placePlannerPoolItemAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("maps NO_UNUSED_PLAN_SLOT to user-friendly error", async () => {
    vi.mocked(placePlannerPoolItemInEntry).mockRejectedValue(
      new Error("NO_UNUSED_PLAN_SLOT"),
    );

    const result = await placePlannerPoolItemAction({
      logId: "log-1",
      familyMemberId: "member-1",
      entryId: "entry-1",
      sourceRecipeId: "recipe-1",
      planSlotId: "slot-1",
      ingredients: [{ ingredientId: "ing-1", unitId: "unit-g", amount: 120 }],
    });

    expect(result).toEqual({
      type: "error",
      message: "No remaining planner slots for this meal.",
    });
  });
});

describe("clearLogEntryAssignmentAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("clears entry assignment and returns success", async () => {
    vi.mocked(clearLogEntryAssignment).mockResolvedValue(undefined);

    const result = await clearLogEntryAssignmentAction({
      logId: "log-1",
      familyMemberId: "member-1",
      entryId: "entry-1",
    });

    expect(result).toEqual({ type: "success" });
    expect(clearLogEntryAssignment).toHaveBeenCalledWith("user-test", {
      logId: "log-1",
      familyMemberId: "member-1",
      entryId: "entry-1",
    });
  });
});

describe("appendNextLogDayAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns validation error for invalid input", async () => {
    const result = await appendNextLogDayAction({ logId: "" });

    expect(result.type).toBe("error");
    expect(appendNextLogDay).not.toHaveBeenCalled();
  });

  it("appends next day and returns date key", async () => {
    vi.mocked(appendNextLogDay).mockResolvedValue({
      type: "success",
      dateKey: "2026-04-04",
      planId: "plan-1",
    });

    const result = await appendNextLogDayAction({ logId: "log-1" });

    expect(result).toEqual({ type: "success", dateKey: "2026-04-04" });
    expect(appendNextLogDay).toHaveBeenCalledWith({ userId: "user-test", logId: "log-1" });
  });
});

describe("removeLogDayAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns validation error for invalid input", async () => {
    const result = await removeLogDayAction({ logId: "", dateKey: "2026-04-10" });

    expect(result.type).toBe("error");
    expect(removeLogDay).not.toHaveBeenCalled();
  });

  it("maps CANNOT_REMOVE_LAST_LOG_DAY to user-friendly error", async () => {
    vi.mocked(removeLogDay).mockRejectedValue(new Error("CANNOT_REMOVE_LAST_LOG_DAY"));

    const result = await removeLogDayAction({ logId: "log-1", dateKey: "2026-04-10" });

    expect(result).toEqual({
      type: "error",
      message: "At least one log day must remain.",
    });
  });

  it("removes day and returns next day key", async () => {
    vi.mocked(removeLogDay).mockResolvedValue({
      type: "success",
      nextDayKey: "2026-04-11",
    });

    const result = await removeLogDayAction({ logId: "log-1", dateKey: "2026-04-10" });

    expect(result).toEqual({ type: "success", nextDayKey: "2026-04-11" });
    expect(removeLogDay).toHaveBeenCalledWith({
      userId: "user-test",
      logId: "log-1",
      dateKey: "2026-04-10",
    });
  });
});

describe("deleteLogAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns error when log id is missing", async () => {
    const result = await deleteLogAction("");
    expect(result).toEqual({ type: "error", message: "Missing log id." });
    expect(deleteLogById).not.toHaveBeenCalled();
  });

  it("deletes log and returns success", async () => {
    vi.mocked(deleteLogById).mockResolvedValue(undefined);
    vi.mocked(getLogs).mockResolvedValue([
      {
        id: "log-2",
        createdAt: new Date("2026-04-10T00:00:00.000Z"),
        plan: {
          id: "plan-2",
          startDate: new Date("2026-04-10T00:00:00.000Z"),
          endDate: new Date("2026-04-16T00:00:00.000Z"),
        },
      },
    ]);
    const result = await deleteLogAction("log-1");
    expect(result).toEqual({ type: "success", nextLogId: "log-2" });
    expect(deleteLogById).toHaveBeenCalledWith("user-test", "log-1");
  });
});
