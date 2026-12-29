"use server";

import { revalidatePath } from "next/cache";
import { ROUTES } from "@/lib/constants";
import {
  appendNextLogDay,
  deleteLogById,
  getLogs,
  moveLogSlot,
  removeLogDay,
  replaceMealSlotWithRecipe,
  clearLogEntryAssignment,
  clearLogSlotForDate,
  duplicateLogEntryToDay,
  placePlannerPoolItemInEntry,
  updateLogRecipeIngredients,
  upsertLogSlot,
  upsertLogSlotForDate,
  saveLogMeal,
  removeLogMeal,
  moveLogMeal,
  duplicateLogMeal,
} from "@/lib/db/logs";
import {
  addRecipeToLogSchema,
  appendNextLogDaySchema,
  clearLogEntryAssignmentSchema,
  clearLogSlotForDateSchema,
  type AddRecipeToLogInput,
  type AppendNextLogDayInput,
  removeLogDaySchema,
  type RemoveLogDayInput,
  placePlannerPoolItemSchema,
  type PlacePlannerPoolItemInput,
  type ClearLogEntryAssignmentInput,
  type ClearLogSlotForDateInput,
  duplicateLogEntrySchema,
  type DuplicateLogEntryInput,
  moveLogSlotSchema,
  type MoveLogSlotInput,
  upsertLogSlotSchema,
  type UpsertLogSlotInput,
  upsertLogSlotForDateSchema,
  type UpsertLogSlotForDateInput,
  updateLogRecipeIngredientsSchema,
  type UpdateLogRecipeIngredientsInput,
  saveLogMealSchema,
  removeLogMealSchema,
  moveLogMealSchema,
  duplicateLogMealSchema,
  type SaveLogMealInput,
  type RemoveLogMealInput,
  type MoveLogMealInput,
  type DuplicateLogMealInput,
} from "@/lib/validations/log";
import { requireUser } from "@/lib/auth/session";

function revalidateLog(logId: string) {
  revalidatePath(ROUTES.logView(logId));
  revalidatePath("/log/plan/[planId]", "page");
}

export async function saveLogMealAction(input: SaveLogMealInput) {
  const parsed = saveLogMealSchema.safeParse(input);
  if (!parsed.success) return { type: "error" as const, message: parsed.error.issues[0]?.message ?? "Invalid meal" };
  try {
    const { id } = await requireUser();
    const result = await saveLogMeal(id, parsed.data);
    revalidateLog(result.logId);
    revalidatePath(ROUTES.log);
    return { type: "success" as const, ...result };
  } catch (error) {
    console.error("Error saving meal", error);
    return { type: "error" as const, message: "Failed to save meal" };
  }
}

export async function removeLogMealAction(input: RemoveLogMealInput) {
  const parsed = removeLogMealSchema.safeParse(input);
  if (!parsed.success) return { type: "error" as const, message: parsed.error.issues[0]?.message ?? "Invalid meal" };
  try {
    const { id } = await requireUser();
    const result = await removeLogMeal(id, parsed.data);
    revalidateLog(result.logId);
    revalidatePath(ROUTES.log);
    return { type: "success" as const, ...result };
  } catch (error) {
    console.error("Error removing meal", error);
    return { type: "error" as const, message: "Failed to remove meal" };
  }
}

export async function moveLogMealAction(input: MoveLogMealInput) {
  const parsed = moveLogMealSchema.safeParse(input);
  if (!parsed.success) return { type: "error" as const, message: parsed.error.issues[0]?.message ?? "Invalid meal" };
  try {
    const { id } = await requireUser();
    const result = await moveLogMeal(id, parsed.data);
    revalidateLog(result.logId);
    revalidatePath(ROUTES.log);
    return { type: "success" as const, ...result };
  } catch (error) {
    console.error("Error moving meal", error);
    return { type: "error" as const, message: "Failed to move meal" };
  }
}

export async function duplicateLogMealAction(input: DuplicateLogMealInput) {
  const parsed = duplicateLogMealSchema.safeParse(input);
  if (!parsed.success) return { type: "error" as const, message: parsed.error.issues[0]?.message ?? "Invalid meal" };
  try {
    const { id } = await requireUser();
    const result = await duplicateLogMeal(id, parsed.data);
    revalidateLog(result.logId);
    revalidatePath(ROUTES.log);
    return { type: "success" as const, ...result };
  } catch (error) {
    console.error("Error duplicating meal", error);
    return { type: "error" as const, message: "Failed to duplicate meal" };
  }
}

export async function updateLogRecipeIngredientsAction(
  input: UpdateLogRecipeIngredientsInput,
) {
  const parsed = updateLogRecipeIngredientsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      type: "error" as const,
      message: parsed.error.issues[0]?.message ?? "Invalid ingredient data",
    };
  }

  try {
    const { id: userId } = await requireUser();
    await updateLogRecipeIngredients(userId, parsed.data);
  } catch (error) {
    console.error("Error updating log recipe ingredients", error);
    return {
      type: "error" as const,
      message: "Failed to update ingredients for this recipe",
    };
  }

  revalidateLog(parsed.data.logId);
  return { type: "success" as const };
}

export async function addRecipeToLogAction(input: AddRecipeToLogInput) {
  const parsed = addRecipeToLogSchema.safeParse(input);
  if (!parsed.success) {
    return {
      type: "error" as const,
      message: parsed.error.issues[0]?.message ?? "Invalid log data",
    };
  }

  try {
    const { id: userId } = await requireUser();
    const { logId } = await replaceMealSlotWithRecipe(userId, parsed.data);
    revalidateLog(logId);
    revalidatePath(ROUTES.log);
    revalidatePath(ROUTES.logCurrent);
    revalidatePath("/");
  } catch (error) {
    console.error("Error adding recipe to log", error);
    if (error instanceof Error && error.message === "LOG_DATE_NOT_GENERATED") {
      return {
        type: "error" as const,
        message: "Selected date is outside generated logs.",
      };
    }
    return {
      type: "error" as const,
      message: "Failed to add recipe to log",
    };
  }

  return { type: "success" as const };
}

export async function upsertLogSlotAction(input: UpsertLogSlotInput) {
  const parsed = upsertLogSlotSchema.safeParse(input);
  if (!parsed.success) {
    return {
      type: "error" as const,
      message: parsed.error.issues[0]?.message ?? "Invalid slot data",
    };
  }

  try {
    const { id: userId } = await requireUser();
    await upsertLogSlot(userId, parsed.data);
  } catch (error) {
    console.error("Error updating log slot", error);
    if (error instanceof Error && error.message === "LOG_SLOT_NOT_EMPTY") {
      return { type: "error" as const, message: "This slot already contains a meal. Edit the meal instead." };
    }
    return {
      type: "error" as const,
      message: "Failed to update log slot",
    };
  }

  revalidateLog(parsed.data.logId);
  return { type: "success" as const };
}

export async function upsertLogSlotForDateAction(input: UpsertLogSlotForDateInput) {
  const parsed = upsertLogSlotForDateSchema.safeParse(input);
  if (!parsed.success) {
    return { type: "error" as const, message: parsed.error.issues[0]?.message ?? "Invalid slot data" };
  }
  try {
    const { id: userId } = await requireUser();
    const result = await upsertLogSlotForDate(userId, parsed.data);
    revalidatePath(ROUTES.log);
    return { type: "success" as const, ...result };
  } catch (error) {
    console.error("Error updating log slot", error);
    if (error instanceof Error && error.message === "LOG_SLOT_NOT_EMPTY") {
      return { type: "error" as const, message: "This slot already contains a meal. Edit the meal instead." };
    }
    if (error instanceof Error && error.message === "PLANLESS_LOG_REQUIRES_MIGRATION") {
      return { type: "error" as const, message: "Logging without a plan requires a database update. Your entry was not saved." };
    }
    if (error instanceof Error && error.message === "NO_UNUSED_PLAN_SLOT") {
      return { type: "error" as const, message: "No remaining planner slots for this meal." };
    }
    return { type: "error" as const, message: "Failed to update log slot" };
  }
}

export async function placePlannerPoolItemAction(input: PlacePlannerPoolItemInput) {
  const parsed = placePlannerPoolItemSchema.safeParse(input);
  if (!parsed.success) {
    return {
      type: "error" as const,
      message: parsed.error.issues[0]?.message ?? "Invalid planner pool data",
    };
  }

  try {
    const { id: userId } = await requireUser();
    await placePlannerPoolItemInEntry(userId, parsed.data);
  } catch (error) {
    console.error("Error placing planner pool item", error);
    if (
      error instanceof Error &&
      (error.message === "NO_UNUSED_PLAN_SLOT_FOR_RECIPE" ||
        error.message === "NO_UNUSED_PLAN_SLOT")
    ) {
      return {
        type: "error" as const,
        message: "No remaining planner slots for this meal.",
      };
    }
    return {
      type: "error" as const,
      message: "Failed to place planner item",
    };
  }

  revalidateLog(parsed.data.logId);
  return { type: "success" as const };
}

export async function clearLogSlotForDateAction(input: ClearLogSlotForDateInput) {
  const parsed = clearLogSlotForDateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      type: "error" as const,
      message: parsed.error.issues[0]?.message ?? "Invalid slot data",
    };
  }

  try {
    const { id: userId } = await requireUser();
    await clearLogSlotForDate(userId, parsed.data);
  } catch (error) {
    console.error("Error clearing log slot", error);
    return {
      type: "error" as const,
      message: "Failed to clear slot assignment",
    };
  }

  revalidatePath(ROUTES.log);
  return { type: "success" as const };
}

export async function clearLogEntryAssignmentAction(input: ClearLogEntryAssignmentInput) {
  const parsed = clearLogEntryAssignmentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      type: "error" as const,
      message: parsed.error.issues[0]?.message ?? "Invalid slot data",
    };
  }

  try {
    const { id: userId } = await requireUser();
    await clearLogEntryAssignment(userId, parsed.data);
  } catch (error) {
    console.error("Error clearing log entry assignment", error);
    return {
      type: "error" as const,
      message: "Failed to clear slot assignment",
    };
  }

  revalidateLog(parsed.data.logId);
  return { type: "success" as const };
}

export async function duplicateLogEntryAction(input: DuplicateLogEntryInput) {
  const parsed = duplicateLogEntrySchema.safeParse(input);
  if (!parsed.success) {
    return {
      type: "error" as const,
      message: parsed.error.issues[0]?.message ?? "Invalid duplicate data",
    };
  }

  try {
    const { id: userId } = await requireUser();
    await duplicateLogEntryToDay(userId, parsed.data);
  } catch (error) {
    console.error("Error duplicating log entry", error);
    if (error instanceof Error && error.message === "TARGET_LOG_ENTRY_NOT_FOUND") {
      return {
        type: "error" as const,
        message: "Selected date does not exist in this log.",
      };
    }
    return {
      type: "error" as const,
      message: "Failed to duplicate log entry",
    };
  }

  revalidateLog(parsed.data.logId);
  return { type: "success" as const };
}

export async function moveLogSlotAction(input: MoveLogSlotInput) {
  const parsed = moveLogSlotSchema.safeParse(input);
  if (!parsed.success) {
    return { type: "error" as const, message: parsed.error.issues[0]?.message ?? "Invalid slot data" };
  }
  try {
    const { id: userId } = await requireUser();
    const result = await moveLogSlot(userId, parsed.data);
    revalidateLog(result.logId);
    revalidatePath(ROUTES.log);
    revalidatePath(ROUTES.logCurrent);
    revalidatePath("/");
    return { type: "success" as const, ...result };
  } catch (error) {
    console.error("Error moving log slot", error);
    return { type: "error" as const, message: "Failed to move log slot" };
  }
}

export async function appendNextLogDayAction(input: AppendNextLogDayInput) {
  const parsed = appendNextLogDaySchema.safeParse(input);
  if (!parsed.success) {
    return {
      type: "error" as const,
      message: parsed.error.issues[0]?.message ?? "Invalid log day request",
    };
  }

  try {
    const { id: userId } = await requireUser();
    const result = await appendNextLogDay({ userId, logId: parsed.data.logId });
    if (result.type === "date_conflict") {
      return result;
    }
    revalidateLog(parsed.data.logId);
    revalidatePath(ROUTES.planView(result.planId));
    revalidatePath(ROUTES.planCurrent);
    return { type: "success" as const, dateKey: result.dateKey };
  } catch (error) {
    console.error("Error appending next log day", error);
    return {
      type: "error" as const,
      message: "Failed to add next day",
    };
  }
}

export async function removeLogDayAction(input: RemoveLogDayInput) {
  const parsed = removeLogDaySchema.safeParse(input);
  if (!parsed.success) {
    return {
      type: "error" as const,
      message: parsed.error.issues[0]?.message ?? "Invalid remove day request",
    };
  }

  try {
    const { id: userId } = await requireUser();
    const result = await removeLogDay({ userId, ...parsed.data });
    if (result.type === "impact_warning") {
      return result;
    }
    revalidateLog(parsed.data.logId);
    return result;
  } catch (error) {
    console.error("Error removing log day", error);
    if (error instanceof Error && error.message === "CANNOT_REMOVE_LAST_LOG_DAY") {
      return {
        type: "error" as const,
        message: "At least one log day must remain.",
      };
    }
    return {
      type: "error" as const,
      message: "Failed to remove day",
    };
  }
}

export async function deleteLogAction(
  logId: string,
): Promise<
  | { type: "success"; nextLogId: string | null }
  | { type: "error"; message: string }
> {
  if (!logId) {
    return { type: "error", message: "Missing log id." };
  }

  try {
    const { id: userId } = await requireUser();
    await deleteLogById(userId, logId);
    const remainingLogs = await getLogs(userId);
    const nextLogId = remainingLogs[0]?.id ?? null;
    revalidateLog(logId);
    revalidatePath(ROUTES.log);
    revalidatePath("/");
    return { type: "success", nextLogId };
  } catch (error) {
    console.error("Error deleting log", error);
    return { type: "error", message: "Failed to delete log." };
  }
}
