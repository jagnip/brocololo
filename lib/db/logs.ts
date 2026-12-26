import { randomUUID } from "node:crypto";
import { cache } from "react";
import {
  LogMealType,
  PlannerMealType,
  Prisma,
} from "@/src/generated/client";
import { prisma } from "./index";
import {
  findDateCollisionsTx,
  assertPlanSlotAvailableForMemberTx,
  findPlanIdForDateTx,
  reserveNextUnusedPlanSlotByCustomNameTx,
  reserveNextUnusedPlanSlotTx,
} from "./planner";
import type {
  ParsedAddRecipeToLogInput,
  PlacePlannerPoolItemInput,
  ClearLogEntryAssignmentInput,
  ClearLogSlotForDateInput,
  DuplicateLogEntryInput,
  MoveLogSlotInput,
  UpsertLogSlotInput,
  UpsertLogSlotForDateInput,
  UpdateLogRecipeIngredientsInput,
} from "@/lib/validations/log";

export async function getLogs(userId: string) {
  return prisma.log.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      createdAt: true,
      plan: {
        select: {
          id: true,
          startDate: true,
          endDate: true,
        },
      },
    },
  });
}

/** Dedupes within a single RSC request when layout and data loaders both need the list. */
export const getLogsCached = cache(getLogs);

export type LogListEntry = Awaited<ReturnType<typeof getLogs>>[number];

/** Log whose plan range contains the given calendar day (UTC date keys), if any. */
export function findLogContainingDate(
  logs: LogListEntry[],
  date: Date,
): LogListEntry | undefined {
  const targetKey = date.toISOString().slice(0, 10);
  return logs.find((log) => {
    if (!log.plan) return false;
    const startKey = log.plan.startDate.toISOString().slice(0, 10);
    const endKey = log.plan.endDate.toISOString().slice(0, 10);
    return targetKey >= startKey && targetKey <= endKey;
  });
}

export async function deleteLogById(userId: string, logId: string) {
  const owned = await prisma.log.findFirst({
    where: { id: logId, userId },
    select: { id: true },
  });
  if (!owned) {
    throw new Error("LOG_NOT_FOUND");
  }
  await prisma.log.delete({
    where: { id: logId },
  });
}

/** Upsert SNACK rows for every day this member already has any log entry (legacy logs pre-snack). */
export async function ensureSnackLogEntriesForMember(
  logId: string,
  familyMemberId: string,
) {
  const memberEntries = await prisma.logEntry.findMany({
    where: { logId, familyMemberId },
    select: { date: true },
  });
  const uniqueDates = [
    ...new Map(
      memberEntries.map((entry) => [
        entry.date.toISOString().slice(0, 10),
        entry.date,
      ]),
    ).values(),
  ];

  for (const date of uniqueDates) {
    await prisma.logEntry.upsert({
      where: {
        logId_date_mealType_familyMemberId: {
          logId,
          date,
          mealType: LogMealType.SNACK,
          familyMemberId,
        },
      },
      update: {},
      create: {
        logId,
        date,
        mealType: LogMealType.SNACK,
        familyMemberId,
      },
    });
  }
}

export async function getLogById(
  userId: string,
  logId: string,
  familyMemberId: string,
) {
  const ownedLog = await prisma.log.findFirst({
    where: { id: logId, userId },
    select: { id: true },
  });
  if (!ownedLog) {
    return null;
  }

  await ensureSnackLogEntriesForMember(logId, familyMemberId);

  return prisma.log.findFirst({
    where: { id: logId, userId },
    select: {
      id: true,
      createdAt: true,
      plan: {
        select: {
          id: true,
          startDate: true,
          endDate: true,
        },
      },
      entries: {
        where: { familyMemberId },
        orderBy: [{ date: "asc" }, { mealType: "asc" }],
        select: {
          id: true,
          date: true,
          mealType: true,
          familyMemberId: true,
          familyMember: {
            select: {
              id: true,
              name: true,
              isSelf: true,
              sortOrder: true,
            },
          },
          recipes: {
            orderBy: { position: "asc" },
            select: {
              id: true,
              position: true,
              planSlotId: true,
              customName: true,
              planSlot: {
                select: {
                  id: true,
                  planId: true,
                  customName: true,
                  date: true,
                  mealType: true,
                },
              },
              sourceRecipe: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  images: {
                    where: { isCover: true },
                    select: { url: true },
                    take: 1,
                  },
                },
              },
            },
          },
          ingredients: {
            orderBy: { id: "asc" },
            select: {
              id: true,
              entryRecipeId: true,
              amount: true,
              ingredient: {
                select: {
                  id: true,
                  name: true,
                  calories: true,
                  proteins: true,
                  fats: true,
                  carbs: true,
                  unitConversions: {
                    select: {
                      unitId: true,
                      gramsPerUnit: true,
                    },
                  },
                },
              },
              unit: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      },
    },
  });
}

export async function getLogByPlanId(
  userId: string,
  planId: string,
  familyMemberId: string,
) {
  const log = await prisma.log.findFirst({
    where: { planId, userId },
    select: { id: true },
  });
  if (!log) {
    return null;
  }
  return getLogById(userId, log.id, familyMemberId);
}

/** Loads one calendar week across all of a user's historical and primary logs. */
export async function getLogWeek(input: {
  userId: string;
  familyMemberId: string;
  startDate: Date;
  endDate: Date;
}) {
  const select = {
      id: true,
      logId: true,
      date: true,
      mealType: true,
      recipes: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          position: true,
          planSlotId: true,
          customName: true,
          planSlot: {
            select: { id: true, planId: true, customName: true, date: true, mealType: true },
          },
          sourceRecipe: {
            select: {
              id: true,
              name: true,
              slug: true,
              images: { where: { isCover: true }, select: { url: true }, take: 1 },
            },
          },
        },
      },
      ingredients: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          entryRecipeId: true,
          amount: true,
          ingredient: {
            select: {
              id: true,
              name: true,
              calories: true,
              proteins: true,
              fats: true,
              carbs: true,
              unitConversions: { select: { unitId: true, gramsPerUnit: true } },
            },
          },
          unit: { select: { id: true, name: true } },
        },
      },
    } satisfies Prisma.LogEntrySelect;
  const baseWhere = {
    familyMemberId: input.familyMemberId,
    date: { gte: input.startDate, lte: input.endDate },
  };

  try {
    return await prisma.logEntry.findMany({
      where: { ...baseWhere, log: { userId: input.userId } },
      orderBy: [{ date: "asc" }, { mealType: "asc" }],
      select,
    });
  } catch (error) {
    // Shared development databases can be temporarily behind this worktree's
    // migration chain. Existing plan-backed logs remain readable until deploy.
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2022") {
      throw error;
    }
    return prisma.logEntry.findMany({
      where: { ...baseWhere, log: { plan: { userId: input.userId } } },
      orderBy: [{ date: "asc" }, { mealType: "asc" }],
      select,
    });
  }
}

export type AppendNextLogDayResult =
  | {
      type: "success";
      dateKey: string;
      planId: string;
    }
  | {
      type: "date_conflict";
      dates: string[];
      conflictingLogIds: string[];
      conflictingPlanIds: string[];
    };

export async function appendNextLogDay(input: { userId: string; logId: string }): Promise<AppendNextLogDayResult> {
  return prisma.$transaction(async (tx) => {
    const log = await tx.log.findFirst({
      where: { id: input.logId, userId: input.userId },
      select: {
        id: true,
        plan: {
          select: {
            id: true,
            endDate: true,
            version: true,
          },
        },
      },
    });

    if (!log) {
      throw new Error("LOG_NOT_FOUND");
    }

    const latestEntry = await tx.logEntry.findFirst({
      where: { logId: input.logId },
      orderBy: { date: "desc" },
      select: { date: true },
    });

    if (!log.plan) throw new Error("LOG_HAS_NO_PLAN");
    const baseDate = latestEntry?.date ?? log.plan.endDate;
    const nextDate = new Date(
      Date.UTC(
        baseDate.getUTCFullYear(),
        baseDate.getUTCMonth(),
        baseDate.getUTCDate() + 1,
      ),
    );
    const nextDateKey = nextDate.toISOString().slice(0, 10);
    // Block collisions with any other plan/log owner for the target day.
    const dateCollision = await findDateCollisionsTx({
      tx,
      userId: input.userId,
      dateKeys: [nextDateKey],
      excludePlanId: log.plan.id,
      excludeLogId: log.id,
    });
    if (dateCollision.dates.length > 0) {
      return {
        type: "date_conflict",
        dates: dateCollision.dates,
        conflictingLogIds: dateCollision.conflictingLogIds,
        conflictingPlanIds: dateCollision.conflictingPlanIds,
      };
    }

    const claimed = await tx.plan.updateMany({
      where: { id: log.plan.id, userId: input.userId, version: log.plan.version },
      data: { version: { increment: 1 } },
    });
    if (claimed.count !== 1) throw new Error("PLAN_VERSION_CONFLICT");

    const logMealTypes = [
      LogMealType.BREAKFAST,
      LogMealType.LUNCH,
      LogMealType.SNACK,
      LogMealType.DINNER,
    ] as const;
    const plannerMealTypes = [
      PlannerMealType.BREAKFAST,
      PlannerMealType.LUNCH,
      PlannerMealType.DINNER,
    ] as const;
    const familyMembers = await tx.familyMember.findMany({
      where: { userId: input.userId },
      select: { id: true },
      orderBy: { sortOrder: "asc" },
    });

    for (const familyMember of familyMembers) {
      for (const mealType of logMealTypes) {
        await tx.logEntry.upsert({
          where: {
            logId_date_mealType_familyMemberId: {
              logId: input.logId,
              date: nextDate,
              mealType,
              familyMemberId: familyMember.id,
            },
          },
          update: {},
          create: {
            logId: input.logId,
            date: nextDate,
            mealType,
            familyMemberId: familyMember.id,
          },
        });
      }
    }
    // Keep planner dates aligned with manually-added log days.
    await tx.planSlot.createMany({
      data: plannerMealTypes.map((mealType) => ({
        planId: log.plan!.id,
        date: nextDate,
        mealType,
        recipeId: null,
        used: false,
      })),
    });
    if (nextDate > log.plan!.endDate) {
      await tx.plan.update({
        where: { id: log.plan!.id },
        data: { endDate: nextDate },
      });
    }

    return { type: "success", dateKey: nextDateKey, planId: log.plan!.id };
  });
}

type RemoveDayImpact = {
  impactedDates: string[];
  impactedLogMealsCount: number;
  impactedPlanMealsCount: number;
  impactedPresetConsumptionsCount: number;
};

export type RemoveLogDayResult =
  | { type: "success"; nextDayKey: string | null }
  | ({ type: "impact_warning" } & RemoveDayImpact);

export async function removeLogDay(input: {
  userId: string;
  logId: string;
  dateKey: string;
  force?: boolean;
}): Promise<RemoveLogDayResult> {
  return prisma.$transaction(async (tx) => {
    const logWithPlan = await tx.log.findFirst({
      where: { id: input.logId, userId: input.userId },
      select: { planId: true, plan: { select: { version: true } } },
    });
    if (!logWithPlan) {
      throw new Error("LOG_NOT_FOUND");
    }

    const distinctDays = await tx.logEntry.findMany({
      where: { logId: input.logId },
      distinct: ["date"],
      orderBy: { date: "asc" },
      select: { date: true },
    });

    if (distinctDays.length <= 1) {
      throw new Error("CANNOT_REMOVE_LAST_LOG_DAY");
    }

    const targetDate = new Date(`${input.dateKey}T00:00:00.000Z`);
    const logWithPlanId = logWithPlan.planId;

    // Impact on the log side: any non-empty meal entry (has recipe or ingredients).
    const nonEmptyLogEntries = await tx.logEntry.findMany({
      where: {
        logId: input.logId,
        date: targetDate,
        OR: [{ recipes: { some: {} } }, { ingredients: { some: {} } }],
      },
      select: { id: true },
    });

    // Impact on the plan side: any planned slot (recipe assigned) on that date.
    const impactedPlanMealsCount = await tx.planSlot.count({
      where: {
        planId: logWithPlanId!,
        date: targetDate,
        recipeId: { not: null },
      },
    });

    const impactedLogMealsCount = nonEmptyLogEntries.length;
    const impactedPresetConsumptionsCount = await tx.logPresetConsumption.count({
      where: { logId: input.logId, date: targetDate, count: { gt: 0 } },
    });
    const hasImpact = impactedLogMealsCount > 0 || impactedPlanMealsCount > 0 || impactedPresetConsumptionsCount > 0;
    if (hasImpact && !input.force) {
      return {
        type: "impact_warning",
        impactedDates: [input.dateKey],
        impactedLogMealsCount,
        impactedPlanMealsCount,
        impactedPresetConsumptionsCount,
      };
    }

    // Only plan-owned logs reach here (day management is off for the date-based Log).
    if (!logWithPlan.plan) throw new Error("LOG_HAS_NO_PLAN");
    const claimed = await tx.plan.updateMany({
      where: { id: logWithPlanId!, userId: input.userId, version: logWithPlan.plan.version },
      data: { version: { increment: 1 } },
    });
    if (claimed.count !== 1) throw new Error("PLAN_VERSION_CONFLICT");

    await tx.logEntry.deleteMany({
      where: {
        logId: input.logId,
        date: targetDate,
      },
    });
    await tx.logPresetConsumption.deleteMany({
      where: { logId: input.logId, date: targetDate },
    });
    // Keep planner dates synced with log date removals.
    await tx.planSlot.deleteMany({
      where: {
        planId: logWithPlanId!,
        date: targetDate,
      },
    });

    const remainingPlanBounds = await tx.planSlot.aggregate({
      where: { planId: logWithPlanId! },
      _min: { date: true },
      _max: { date: true },
    });
    if (remainingPlanBounds._min?.date && remainingPlanBounds._max?.date) {
      await tx.plan.update({
        where: { id: logWithPlanId! },
        data: {
          startDate: remainingPlanBounds._min.date,
          endDate: remainingPlanBounds._max.date,
        },
      });
    }

    const remainingDays = await tx.logEntry.findMany({
      where: { logId: input.logId },
      distinct: ["date"],
      orderBy: { date: "asc" },
      select: { date: true },
    });

    return {
      type: "success",
      nextDayKey: remainingDays[0]?.date.toISOString().slice(0, 10) ?? null,
    };
  });
}

export async function updateLogRecipeIngredients(
  userId: string,
  input: UpdateLogRecipeIngredientsInput,
) {
  await prisma.$transaction(async (tx) => {
    const ownedLog = await tx.log.findFirst({
      where: { id: input.logId, plan: { userId } },
      select: { id: true, planId: true },
    });
    if (!ownedLog) {
      throw new Error("LOG_NOT_FOUND");
    }

    const entry = await tx.logEntry.findFirst({
      where: {
        id: input.entryId,
        logId: input.logId,
        familyMemberId: input.familyMemberId,
      },
      select: { id: true },
    });

    if (!entry) {
      throw new Error("LOG_ENTRY_NOT_FOUND");
    }

    const entryRecipe = await tx.logEntryRecipe.findFirst({
      where: {
        id: input.entryRecipeId,
        entryId: input.entryId,
      },
      select: { id: true },
    });

    if (!entryRecipe) {
      throw new Error("ENTRY_RECIPE_NOT_FOUND");
    }

    await assertIngredientRowsHaveSupportedUnits(tx, input.ingredients);

    await tx.logIngredient.deleteMany({
      where: {
        entryId: input.entryId,
        entryRecipeId: input.entryRecipeId,
      },
    });

    if (input.ingredients.length > 0) {
      await tx.logIngredient.createMany({
        data: input.ingredients.map((row) => ({
          entryId: input.entryId,
          entryRecipeId: input.entryRecipeId,
          ingredientId: row.ingredientId,
          amount: row.amount,
          unitId: row.unitId,
        })),
      });
    }
  });
}

export async function upsertLogSlot(userId: string, input: UpsertLogSlotInput) {
  await prisma.$transaction(async (tx) => {
    const ownedLog = await tx.log.findFirst({
      where: { id: input.logId, plan: { userId } },
      select: { id: true, planId: true },
    });
    if (!ownedLog) {
      throw new Error("LOG_NOT_FOUND");
    }

    const entry = await tx.logEntry.findFirst({
      where: {
        id: input.entryId,
        logId: input.logId,
        familyMemberId: input.familyMemberId,
      },
      select: { id: true, mealType: true },
    });

    if (!entry) {
      throw new Error("LOG_ENTRY_NOT_FOUND");
    }

    if (!ownedLog.planId) throw new Error("LOG_HAS_NO_PLAN");
    const log = { planId: ownedLog.planId };

    await assertIngredientRowsHaveSupportedUnits(tx, input.ingredients);

    await tx.logIngredient.deleteMany({
      where: {
        entryId: input.entryId,
      },
    });

    await tx.logEntryRecipe.deleteMany({
      where: {
        entryId: input.entryId,
      },
    });

    let nextEntryRecipeId: string | null = null;
    const skipPlanSlotReservation = entry.mealType === LogMealType.SNACK;

    if (input.recipeId) {
      const reservedPlanSlotId = skipPlanSlotReservation
        ? null
        : await reserveNextUnusedPlanSlotTx({
            tx,
            planId: log.planId,
            recipeId: input.recipeId,
            familyMemberId: input.familyMemberId,
          });

      const createdRecipe = await tx.logEntryRecipe.create({
        data: {
          entryId: input.entryId,
          sourceRecipeId: input.recipeId,
          planSlotId: reservedPlanSlotId ?? undefined,
          position: 0,
        },
        select: { id: true },
      });
      nextEntryRecipeId = createdRecipe.id;
    } else if (input.planIdeaCustomName) {
      let reservedPlanSlotId: string | null = null;
      if (!skipPlanSlotReservation) {
        if (input.planSlotId) {
          await assertPlanSlotAvailableForMemberTx({
            tx,
            planId: log.planId,
            planSlotId: input.planSlotId,
            familyMemberId: input.familyMemberId,
          });
          reservedPlanSlotId = input.planSlotId;
        } else {
          reservedPlanSlotId = await reserveNextUnusedPlanSlotByCustomNameTx({
            tx,
            planId: log.planId,
            customName: input.planIdeaCustomName,
            familyMemberId: input.familyMemberId,
          });
        }
      }

      const createdRecipe = await tx.logEntryRecipe.create({
        data: {
          entryId: input.entryId,
          sourceRecipeId: null,
          customName: input.planIdeaCustomName,
          planSlotId: reservedPlanSlotId ?? undefined,
          position: 0,
        },
        select: { id: true },
      });
      nextEntryRecipeId = createdRecipe.id;
    }

    if (input.ingredients.length > 0) {
      await tx.logIngredient.createMany({
        data: input.ingredients.map((row) => ({
          entryId: input.entryId,
          entryRecipeId: nextEntryRecipeId,
          ingredientId: row.ingredientId,
          amount: row.amount,
          unitId: row.unitId,
        })),
      });
    }
  });
}

export async function upsertLogSlotForDate(
  userId: string,
  input: UpsertLogSlotForDateInput,
) {
  return withLogWriteTransaction(async (tx, legacySchema) => {
    await assertIngredientRowsHaveSupportedUnits(tx, input.ingredients);
    const { logId, entryId } = await resolveWritableLogEntryTx({
      tx,
      userId,
      familyMemberId: input.familyMemberId,
      date: utcCalendarDateForLogEntry(input.dateKey),
      mealType: input.mealType,
      legacySchema,
    });
    await tx.logIngredient.deleteMany({ where: { entryId } });
    await tx.logEntryRecipe.deleteMany({ where: { entryId } });

    let entryRecipeId: string | null = null;
    if (input.recipeId || input.planIdeaCustomName) {
      const planSlotId = await resolvePlanSlotForDateTx({
        tx,
        userId,
        date: utcCalendarDateForLogEntry(input.dateKey),
        mealType: input.mealType,
        familyMemberId: input.familyMemberId,
        recipeId: input.recipeId,
        planIdeaCustomName: input.planIdeaCustomName ?? null,
        planSlotId: input.planSlotId ?? null,
      });
      const recipe = await tx.logEntryRecipe.create({
        data: {
          entryId,
          sourceRecipeId: input.recipeId ?? undefined,
          customName: input.recipeId ? null : input.planIdeaCustomName,
          planSlotId: planSlotId ?? undefined,
          position: 0,
        },
        select: { id: true },
      });
      entryRecipeId = recipe.id;
    }
    if (input.ingredients.length > 0) {
      await tx.logIngredient.createMany({
        data: input.ingredients.map((row) => ({
          entryId,
          entryRecipeId,
          ingredientId: row.ingredientId,
          amount: row.amount,
          unitId: row.unitId,
        })),
      });
    }
    return { logId, entryId, entryRecipeId };
  });
}

export async function placePlannerPoolItemInEntry(
  userId: string,
  input: PlacePlannerPoolItemInput,
) {
  await prisma.$transaction(async (tx) => {
    const ownedLog = await tx.log.findFirst({
      where: { id: input.logId, plan: { userId } },
      select: { id: true, planId: true },
    });
    if (!ownedLog) {
      throw new Error("LOG_NOT_FOUND");
    }

    const entry = await tx.logEntry.findFirst({
      where: {
        id: input.entryId,
        logId: input.logId,
        familyMemberId: input.familyMemberId,
      },
      select: { id: true },
    });

    if (!entry) {
      throw new Error("LOG_ENTRY_NOT_FOUND");
    }

    if (!ownedLog.planId) throw new Error("LOG_HAS_NO_PLAN");
    const log = { planId: ownedLog.planId };

    await assertIngredientRowsHaveSupportedUnits(tx, input.ingredients);

    await tx.logIngredient.deleteMany({
      where: {
        entryId: input.entryId,
      },
    });

    await tx.logEntryRecipe.deleteMany({
      where: {
        entryId: input.entryId,
      },
    });

    await assertPlanSlotAvailableForMemberTx({
      tx,
      planId: log.planId,
      planSlotId: input.planSlotId,
      familyMemberId: input.familyMemberId,
    });

    const planSlot = await tx.planSlot.findFirst({
      where: { id: input.planSlotId, planId: log.planId },
      select: { customName: true },
    });

    // Link pool placements via LogEntryRecipe; per-person visibility is derived from planSlotId.
    const entryRecipe = await tx.logEntryRecipe.create({
      data: {
        entryId: input.entryId,
        sourceRecipeId: input.sourceRecipeId,
        customName: input.sourceRecipeId ? null : planSlot?.customName,
        planSlotId: input.planSlotId,
        position: 0,
      },
      select: { id: true },
    });

    if (input.ingredients.length > 0) {
      await tx.logIngredient.createMany({
        data: input.ingredients.map((row) => ({
          entryId: input.entryId,
          entryRecipeId: entryRecipe.id,
          ingredientId: row.ingredientId,
          amount: row.amount,
          unitId: row.unitId,
        })),
      });
    }
  });
}

export async function clearLogEntryAssignment(
  userId: string,
  input: ClearLogEntryAssignmentInput,
) {
  await prisma.$transaction(async (tx) => {
    const ownedLog = await tx.log.findFirst({
      where: { id: input.logId, plan: { userId } },
      select: { id: true },
    });
    if (!ownedLog) {
      throw new Error("LOG_NOT_FOUND");
    }

    const entry = await tx.logEntry.findFirst({
      where: {
        id: input.entryId,
        logId: input.logId,
        familyMemberId: input.familyMemberId,
      },
      select: { id: true },
    });

    if (!entry) {
      throw new Error("LOG_ENTRY_NOT_FOUND");
    }

    await tx.logIngredient.deleteMany({
      where: {
        entryId: input.entryId,
      },
    });

    await tx.logEntryRecipe.deleteMany({
      where: {
        entryId: input.entryId,
      },
    });
  });
}

/**
 * Empties a person's meal slot on a date. Deleting its recipe links is what returns
 * a planned meal to the pool, since "used" is derived from those links.
 */
export async function clearLogSlotForDate(
  userId: string,
  input: ClearLogSlotForDateInput,
) {
  await prisma.$transaction(async (tx) => {
    const entry = await tx.logEntry.findFirst({
      where: {
        familyMemberId: input.familyMemberId,
        date: utcCalendarDateForLogEntry(input.dateKey),
        mealType: input.mealType,
        log: { userId },
      },
      select: { id: true },
    });
    // Nothing recorded for this slot: already clear.
    if (!entry) return;
    await tx.logIngredient.deleteMany({ where: { entryId: entry.id } });
    await tx.logEntryRecipe.deleteMany({ where: { entryId: entry.id } });
  });
}

export async function duplicateLogEntryToDay(
  userId: string,
  input: DuplicateLogEntryInput,
) {
  await prisma.$transaction(async (tx) => {
    const ownedLog = await tx.log.findFirst({
      where: { id: input.logId, plan: { userId } },
      select: { id: true, planId: true },
    });
    if (!ownedLog) {
      throw new Error("LOG_NOT_FOUND");
    }

    const sourceEntry = await tx.logEntry.findFirst({
      where: {
        id: input.sourceEntryId,
        logId: input.logId,
        familyMemberId: input.familyMemberId,
      },
      select: { id: true },
    });
    if (!sourceEntry) {
      throw new Error("LOG_ENTRY_NOT_FOUND");
    }

    const targetDate = new Date(`${input.targetDay}T00:00:00.000Z`);
    const targetEntry = await tx.logEntry.findFirst({
      where: {
        logId: input.logId,
        familyMemberId: input.familyMemberId,
        date: targetDate,
        mealType: input.targetMealType,
      },
      select: { id: true },
    });
    if (!targetEntry) {
      throw new Error("TARGET_LOG_ENTRY_NOT_FOUND");
    }

    if (!ownedLog.planId) throw new Error("LOG_HAS_NO_PLAN");
    const log = { planId: ownedLog.planId };

    await assertIngredientRowsHaveSupportedUnits(tx, input.ingredients);

    await tx.logIngredient.deleteMany({
      where: {
        entryId: targetEntry.id,
      },
    });

    await tx.logEntryRecipe.deleteMany({
      where: {
        entryId: targetEntry.id,
      },
    });

    let reservedPlanSlotId: string | null = null;
    if (input.sourceRecipeId) {
      // Preferred path: link an unlogged plan slot for this person when one exists.
      reservedPlanSlotId = await reserveNextUnusedPlanSlotTx({
        tx,
        planId: log.planId,
        recipeId: input.sourceRecipeId,
        familyMemberId: input.familyMemberId,
      });
      // If no unlinked slot exists, still duplicate as a recipe-backed entry without pool impact.
      // This supports batch-cook/customized copies beyond planned pool count.
    }

    let targetEntryRecipeId: string | null = null;
    if (input.sourceRecipeId) {
      const targetRecipe = await tx.logEntryRecipe.create({
        data: {
          entryId: targetEntry.id,
          sourceRecipeId: input.sourceRecipeId,
          planSlotId: reservedPlanSlotId ?? undefined,
          position: 0,
        },
        select: { id: true },
      });
      targetEntryRecipeId = targetRecipe.id;
    }

    if (input.ingredients.length > 0) {
      await tx.logIngredient.createMany({
        data: input.ingredients.map((row) => ({
          entryId: targetEntry.id,
          entryRecipeId: targetEntryRecipeId,
          ingredientId: row.ingredientId,
          amount: row.amount,
          unitId: row.unitId,
        })),
      });
    }
  });
}

export async function moveLogSlot(userId: string, input: MoveLogSlotInput) {
  return prisma.$transaction(async (tx) => {
    // Serialize date-based slot creation with the existing journal write path.
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR NO KEY UPDATE`;
    const date = utcCalendarDateForLogEntry(input.date);
    const source = await tx.logEntry.findFirst({
      where: {
        id: input.sourceEntryId,
        date,
        familyMemberId: input.familyMemberId,
        familyMember: { userId },
        log: { userId },
      },
      select: { id: true, logId: true, mealType: true },
    });
    if (!source) throw new Error("LOG_ENTRY_NOT_FOUND");

    const target = await tx.logEntry.findFirst({
      where: {
        logId: source.logId,
        date,
        familyMemberId: input.familyMemberId,
        mealType: input.targetMealType,
      },
      select: { id: true },
    });
    if (input.targetEntryId && target?.id !== input.targetEntryId) {
      throw new Error("TARGET_LOG_ENTRY_NOT_FOUND");
    }
    if (source.mealType === input.targetMealType) {
      return { logId: source.logId, targetEntryId: source.id };
    }
    const targetId = target?.id ?? (await tx.logEntry.create({
      data: { logId: source.logId, date, familyMemberId: input.familyMemberId, mealType: input.targetMealType },
      select: { id: true },
    })).id;

    // Lock both parents in a stable order, including against new child inserts.
    const ids = [source.id, targetId].sort();
    await tx.$queryRaw`SELECT id FROM log_entries WHERE id IN (${ids[0]}, ${ids[1]}) ORDER BY id FOR UPDATE`;
    const recipes = await tx.logEntryRecipe.findMany({
      where: { entryId: { in: ids } }, select: { id: true, entryId: true },
    });
    const ingredients = await tx.logIngredient.findMany({
      where: { entryId: { in: ids } }, select: { id: true, entryId: true },
    });
    for (const [from, to] of [[source.id, targetId], [targetId, source.id]]) {
      await tx.logIngredient.updateMany({
        where: { id: { in: ingredients.filter((row) => row.entryId === from).map((row) => row.id) } },
        data: { entryId: to },
      });
      await tx.logEntryRecipe.updateMany({
        where: { id: { in: recipes.filter((row) => row.entryId === from).map((row) => row.id) } },
        data: { entryId: to },
      });
    }
    return { logId: source.logId, targetEntryId: targetId };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

async function assertIngredientRowsHaveSupportedUnits(
  tx: Prisma.TransactionClient,
  rows: Array<{ ingredientId: string; unitId: string }>,
) {
  const ingredientIds = [...new Set(rows.map((row) => row.ingredientId))];
  const ingredients = await tx.ingredient.findMany({
    where: { id: { in: ingredientIds } },
    select: {
      id: true,
      unitConversions: {
        select: {
          unitId: true,
        },
      },
    },
  });
  const ingredientById = new Map(
    ingredients.map((ingredient) => [ingredient.id, ingredient]),
  );

  for (const row of rows) {
    const ingredient = ingredientById.get(row.ingredientId);
    if (!ingredient) {
      throw new Error("INGREDIENT_NOT_FOUND");
    }

    const supportsUnit = ingredient.unitConversions.some(
      (conversion) => conversion.unitId === row.unitId,
    );
    if (!supportsUnit) {
      throw new Error("UNIT_NOT_ALLOWED_FOR_INGREDIENT");
    }
  }
}

/**
 * Log `?day=YYYY-MM-DD` and `buildLogDays` dateKey use `date.toISOString().slice(0, 10)` (UTC).
 * `new Date(d).setHours(0,0,0,0)` uses *local* midnight and can shift the UTC calendar day,
 * so the entry lands on the wrong PostgreSQL DATE vs the picker value.
 */
function utcCalendarDateForLogEntry(value: Date | string): Date {
  if (typeof value === "string") {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
    if (match) {
      const y = Number(match[1]);
      const m = Number(match[2]) - 1;
      const d = Number(match[3]);
      return new Date(Date.UTC(y, m, d));
    }
  }
  const v = value instanceof Date ? value : new Date(value);
  return new Date(
    Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate()),
  );
}

class LegacyLogSchemaError extends Error {}

/**
 * Links a date-based log meal to its meal plan, matching plan-owned logs: an explicit
 * pool slot must still be unused by this person; otherwise the oldest unused matching
 * slot in the plan covering the date is consumed (FIFO). Snacks never consume slots.
 */
async function resolvePlanSlotForDateTx(input: {
  tx: Prisma.TransactionClient;
  userId: string;
  date: Date;
  mealType: LogMealType;
  familyMemberId: string;
  recipeId: string | null;
  planIdeaCustomName: string | null;
  planSlotId: string | null;
}): Promise<string | null> {
  if (input.planSlotId) {
    const slot = await input.tx.planSlot.findFirst({
      where: { id: input.planSlotId, plan: { userId: input.userId } },
      select: { id: true, planId: true },
    });
    if (!slot) throw new Error("PLAN_SLOT_NOT_FOUND");
    await assertPlanSlotAvailableForMemberTx({
      tx: input.tx,
      planId: slot.planId,
      planSlotId: slot.id,
      familyMemberId: input.familyMemberId,
    });
    return slot.id;
  }

  if (input.mealType === LogMealType.SNACK) return null;
  const planId = await findPlanIdForDateTx(input.tx, input.userId, input.date);
  if (!planId) return null;

  if (input.recipeId) {
    return reserveNextUnusedPlanSlotTx({
      tx: input.tx,
      planId,
      recipeId: input.recipeId,
      familyMemberId: input.familyMemberId,
    });
  }
  if (input.planIdeaCustomName) {
    return reserveNextUnusedPlanSlotByCustomNameTx({
      tx: input.tx,
      planId,
      customName: input.planIdeaCustomName,
      familyMemberId: input.familyMemberId,
    });
  }
  return null;
}

async function withLogWriteTransaction<T>(
  write: (tx: Prisma.TransactionClient, legacySchema: boolean) => Promise<T>,
) {
  try {
    return await prisma.$transaction((tx) => write(tx, false));
  } catch (error) {
    if (!(error instanceof LegacyLogSchemaError)) throw error;
    // A failed statement aborts the PostgreSQL transaction. Retry with a fresh one.
    return prisma.$transaction((tx) => write(tx, true));
  }
}

async function resolveWritableLogEntryTx(input: {
  tx: Prisma.TransactionClient;
  userId: string;
  familyMemberId: string;
  date: Date;
  mealType: LogMealType;
  legacySchema: boolean;
}) {
  await input.tx.$queryRaw`SELECT id FROM users WHERE id = ${input.userId} FOR NO KEY UPDATE`;
  const member = await input.tx.familyMember.findFirst({
    where: { id: input.familyMemberId, userId: input.userId },
    select: { id: true },
  });
  if (!member) throw new Error("FAMILY_MEMBER_NOT_FOUND");

  const owners = await input.tx.logEntry.findMany({
    where: {
      date: input.date,
      log: input.legacySchema ? { plan: { userId: input.userId } } : { userId: input.userId },
    },
    distinct: ["logId"],
    select: { logId: true },
  }).catch((error: unknown) => {
    if (!input.legacySchema && error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2022") {
      throw new LegacyLogSchemaError();
    }
    throw error;
  });
  if (owners.length > 1) throw new Error("LOG_DATE_PARTITION_CONFLICT");

  let logId: string | undefined = owners[0]?.logId;
  if (!logId && input.legacySchema) {
    const nextDay = new Date(input.date);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    const plans = await input.tx.plan.findMany({
      where: {
        userId: input.userId,
        startDate: { lt: nextDay },
        endDate: { gte: input.date },
      },
      select: { id: true, log: { select: { id: true } } },
      take: 2,
    });
    if (plans.length > 1) throw new Error("LOG_DATE_PARTITION_CONFLICT");
    const plan = plans[0];
    if (!plan) throw new Error("PLANLESS_LOG_REQUIRES_MIGRATION");
    logId = plan.log?.id;
    if (!logId) {
      // The generated client's create requires user_id, absent on this schema.
      const [created] = await input.tx.$queryRaw<{ id: string }[]>`
        INSERT INTO logs (id, plan_id) VALUES (${randomUUID()}, ${plan.id})
        ON CONFLICT (plan_id) DO UPDATE SET plan_id = EXCLUDED.plan_id
        RETURNING id
      `;
      logId = created.id;
    }
  }
  if (!logId) {
    const primary = await input.tx.log.findFirst({
      where: { userId: input.userId, isPrimaryJournal: true },
      select: { id: true },
    });
    if (primary) {
      logId = primary.id;
    } else {
      const created = await input.tx.log.create({
        data: { userId: input.userId, isPrimaryJournal: true },
        select: { id: true },
      });
      logId = created.id;
    }
  }

  const entry = await input.tx.logEntry.upsert({
    where: {
      logId_date_mealType_familyMemberId: {
        logId,
        date: input.date,
        mealType: input.mealType,
        familyMemberId: input.familyMemberId,
      },
    },
    update: {},
    create: {
      logId,
      date: input.date,
      mealType: input.mealType,
      familyMemberId: input.familyMemberId,
    },
    select: { id: true },
  });
  return { logId, entryId: entry.id };
}

export async function replaceMealSlotWithRecipe(
  userId: string,
  input: ParsedAddRecipeToLogInput,
) {
  return withLogWriteTransaction(async (tx, legacySchema) => {
    const date = utcCalendarDateForLogEntry(input.date);

    await assertIngredientRowsHaveSupportedUnits(tx, input.ingredients);
    const { logId, entryId } = await resolveWritableLogEntryTx({
      tx,
      userId,
      familyMemberId: input.familyMemberId,
      date,
      mealType: input.mealType,
      legacySchema,
    });

    await tx.logIngredient.deleteMany({
      where: {
        entryId,
      },
    });
    await tx.logEntryRecipe.deleteMany({
      where: {
        entryId,
      },
    });

    // Recipe-page logging still consumes the oldest unused planned meal on plan days.
    const planSlotId = await resolvePlanSlotForDateTx({
      tx,
      userId,
      date,
      mealType: input.mealType,
      familyMemberId: input.familyMemberId,
      recipeId: input.recipeId,
      planIdeaCustomName: null,
      planSlotId: null,
    });

    const createdRecipe = await tx.logEntryRecipe.create({
      data: {
        entryId,
        sourceRecipeId: input.recipeId,
        planSlotId: planSlotId ?? undefined,
        position: 0,
      },
      select: {
        id: true,
      },
    });

    if (input.ingredients.length > 0) {
      await tx.logIngredient.createMany({
        data: input.ingredients.map((row) => ({
          entryId,
          entryRecipeId: createdRecipe.id,
          ingredientId: row.ingredientId,
          amount: row.amount,
          unitId: row.unitId,
        })),
      });
    }

    return { logId };
  });
}
