import { cache } from "react";
import { randomUUID } from "node:crypto";
import { allocateStoredMeals } from "@/lib/planner/allocate-stored-meals";
import {
  PlanBatchSaveData,
  PlanCustomMeal,
  SlotInputType,
  SlotSaveData,
} from "@/types/planner";
import { resolveRecipeIngredientRowsForMember } from "@/lib/recipes/ingredient-adjustments";
import {
  LogMealType,
  PlannerMealType,
  Prisma,
} from "@/src/generated/client";
import { getRecipeDisplayImageUrl } from "@/lib/recipes/image";
import { getRollingCustomMealKey } from "@/lib/planner/custom-meal-identity";
import type { RollingMealType } from "@/lib/validations/planner";
import { prisma } from "./index";
import { assertCatalogIngredients } from "./ingredient-visibility";
import { deleteRollingPlanTx, ensureRollingLifecycleTx, reconcileRollingBatchRemaindersTx, syncRollingPlanTx, verifyRollingBatchAssignmentsTx } from "./rolling-meals";

const recipeInclude = {
  categories: {
    select: { id: true, slug: true, name: true, type: true },
  },
  ingredientGroups: {
    orderBy: { position: "asc" as const },
  },
  ingredients: {
    orderBy: { position: "asc" as const },
    include: {
      group: true,
      memberAdjustments: {
        select: {
          familyMemberId: true,
          kind: true,
          ingredientId: true,
          amount: true,
          unitId: true,
          additionalInfo: true,
        },
      },
      ingredient: {
        include: {
          category: {
            select: { id: true, name: true, slug: true, sortOrder: true },
          },
          unitConversions: {
            include: {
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
      unit: true,
    },
  },
  instructions: {
    orderBy: { position: "asc" as const },
    include: {
      ingredients: {
        include: {
          recipeIngredient: {
            include: {
              memberAdjustments: {
                select: {
                  familyMemberId: true,
                  kind: true,
                  ingredientId: true,
                  amount: true,
                  unitId: true,
                  additionalInfo: true,
                },
              },
              ingredient: {
                include: {
                  category: {
                    select: { id: true, name: true, slug: true, sortOrder: true },
                  },
                  unitConversions: {
                    include: {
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
              unit: true,
            },
          },
        },
      },
    },
  },
  images: true,
  audienceMembers: {
    select: { familyMemberId: true },
  },
  memberPortions: true,
  memberPreferences: {
    select: { familyMemberId: true, preference: true },
  },
} as const;

function mapCustomMealFromSlot(slot: {
  customName: string | null;
  customIngredients: Array<{
    ingredientId: string;
    unitId: string | null;
    amount: number | null;
  }>;
}): PlanCustomMeal | null {
  if (!slot.customName) {
    return null;
  }

  return {
    name: slot.customName,
    ingredients: slot.customIngredients.map((row) => ({
      ingredientId: row.ingredientId,
      unitId: row.unitId,
      amount: row.amount,
    })),
  };
}

function buildCustomIngredientCreates(customMeal: PlanCustomMeal | null | undefined) {
  if (!customMeal || customMeal.ingredients.length === 0) {
    return undefined;
  }

  return {
    create: customMeal.ingredients.map((row, index) => ({
      ingredientId: row.ingredientId,
      unitId: row.unitId,
      amount: row.amount,
      position: index,
    })),
  };
}

function buildSlotAudienceCreates(cookingFamilyMemberIds: string[] | undefined) {
  const ids = [...new Set(cookingFamilyMemberIds ?? [])];
  if (ids.length === 0) {
    return undefined;
  }
  return {
    create: ids.map((familyMemberId) => ({ familyMemberId })),
  };
}

function batchSaveDataToCreateData(batch: PlanBatchSaveData) {
  return {
    id: batch.id,
    recipeId: batch.recipeId,
    storageRows: {
      create: batch.storageRows.map((row, position) => ({
        count: row.count,
        position,
        audienceMembers: {
          create: [...new Set(row.cookingFamilyMemberIds)].map(
            (familyMemberId) => ({ familyMemberId }),
          ),
        },
      })),
    },
  };
}

async function assertOwnedBatchData(params: {
  tx: Prisma.TransactionClient;
  userId: string;
  slots: Array<{ recipeId: string | null; batchGroupId?: string | null; alreadyCooked?: boolean }>;
  batches: PlanBatchSaveData[];
}) {
  const cookedSlots = params.slots.filter((slot) => slot.alreadyCooked);
  if (cookedSlots.length > 0) {
    const cookedRecipeIds = [...new Set(cookedSlots.map((slot) => slot.recipeId))];
    if (cookedRecipeIds.includes(null)) throw new Error("INVALID_ALREADY_COOKED_RECIPE");
    const count = await params.tx.recipe.count({
      where: {
        userId: params.userId,
        id: { in: cookedRecipeIds as string[] },
        isBatchRecipe: true,
      },
    });
    if (count !== cookedRecipeIds.length) throw new Error("INVALID_ALREADY_COOKED_RECIPE");
  }
  if (params.batches.length === 0) return;
  const recipeIds = [...new Set(params.batches.map((batch) => batch.recipeId))];
  const memberIds = [
    ...new Set(
      params.batches.flatMap((batch) =>
        batch.storageRows.flatMap((row) => row.cookingFamilyMemberIds),
      ),
    ),
  ];
  const [recipeCount, memberCount] = await Promise.all([
    params.tx.recipe.count({
      where: {
        userId: params.userId,
        id: { in: recipeIds },
        isBatchRecipe: true,
      },
    }),
    params.tx.familyMember.count({ where: { userId: params.userId, id: { in: memberIds } } }),
  ]);
  if (recipeCount !== recipeIds.length || memberCount !== memberIds.length) {
    throw new Error("INVALID_PLAN_BATCH_OWNERSHIP");
  }
  for (const batch of params.batches) {
    const hasMatchingSlot = params.slots.some(
      (slot) =>
        slot.batchGroupId === batch.id && slot.recipeId === batch.recipeId,
    );
    if (!hasMatchingSlot) {
      throw new Error("INVALID_PLAN_BATCH");
    }
  }
}

function slotInputToCreateData(s: SlotInputType) {
  const customMeal = s.customMeal;
  const hasCustom = customMeal != null;

  return {
    date: s.date,
    mealType: s.mealType,
    placementId: s.recipe || hasCustom ? (s.placementId ?? null) : null,
    recipeId: hasCustom ? null : (s.recipe?.id ?? null),
    customName: hasCustom ? customMeal.name : null,
    used: s.used,
    isRolledOver: s.isRolledOver ?? false,
    alreadyCooked: s.alreadyCooked ?? false,
    extraPortions: s.recipe ? (s.extraPortions ?? 0) : 0,
    batchGroupId: s.batchGroupId ?? null,
    audienceMembers: buildSlotAudienceCreates(s.cookingFamilyMemberIds),
    customIngredients: hasCustom
      ? buildCustomIngredientCreates(customMeal)
      : undefined,
    alternatives: hasCustom
      ? undefined
      : {
          create: s.alternatives.map((alt, index) => ({
            recipeId: alt.id,
            rank: index,
          })),
        },
  };
}

function slotSaveDataToCreateData(s: SlotSaveData) {
  const hasCustom = s.customMeal != null;

  return {
    date: s.date,
    mealType: s.mealType,
    placementId: s.recipeId || hasCustom ? (s.placementId ?? null) : null,
    recipeId: hasCustom ? null : s.recipeId,
    customName: hasCustom ? s.customMeal!.name : null,
    used: s.used,
    isRolledOver: s.isRolledOver ?? false,
    alreadyCooked: s.alreadyCooked ?? false,
    extraPortions: s.recipeId ? (s.extraPortions ?? 0) : 0,
    batchGroupId: s.batchGroupId ?? null,
    audienceMembers: buildSlotAudienceCreates(s.cookingFamilyMemberIds),
    customIngredients: hasCustom
      ? buildCustomIngredientCreates(s.customMeal)
      : undefined,
    alternatives: hasCustom
      ? undefined
      : {
          create: s.alternativeRecipeIds.map((recipeId, index) => ({
            recipeId,
            rank: index,
          })),
        },
  };
}

async function transferStoredMealsTx(tx: Prisma.TransactionClient, userId: string, planId: string, slots: SlotSaveData[]) {
  const transferred = new Set<string>();
  const candidates = slots.filter((slot) => slot.recipeId && slot.placementId && !slot.used && !slot.rollingQueueClaim);
  if (candidates.length === 0) return transferred;
  const recipeIds = [...new Set(candidates.map((slot) => slot.recipeId!))];
  const lots = await tx.storedMealLot.findMany({
    where: { userId, recipeId: { in: recipeIds }, count: { gt: 0 } },
    include: { audienceMembers: true, recipe: { select: { name: true } } },
  });
  for (const recipeId of recipeIds) {
    const recipeSlots = candidates.filter((slot) => slot.recipeId === recipeId);
    const recipeLots = lots.filter((lot) => lot.recipeId === recipeId);
    const allocations = allocateStoredMeals(recipeLots.map((lot) => ({
      id: lot.id, count: lot.count, cookedAt: lot.cookedAt,
      cookingFamilyMemberIds: lot.audienceMembers.map((member) => member.familyMemberId),
    })), recipeSlots);
    for (const [index, lotId] of allocations.entries()) {
      if (!lotId) continue;
      const lot = recipeLots.find((candidate) => candidate.id === lotId)!;
      const slot = recipeSlots[index]!;
      const previousCount = lot.count;
      const where = { id: lot.id, userId, version: lot.version, count: previousCount };
      const changed = previousCount === 1
        ? await tx.storedMealLot.deleteMany({ where })
        : await tx.storedMealLot.updateMany({ where, data: { count: { decrement: 1 }, version: { increment: 1 } } });
      if (changed.count !== 1) throw new Error("STORED_MEAL_CONFLICT");
      await tx.storedMealEvent.create({ data: {
        userId, lotId: previousCount === 1 ? null : lot.id, sourceLotId: lot.id,
        recipeId, recipeName: lot.recipe.name, type: "TRANSFERRED", quantity: 1,
        previousCount, nextCount: previousCount - 1, placementId: slot.placementId,
        destinationPlanId: planId, destinationDate: slot.date, destinationMeal: slot.mealType,
      } });
      lot.count--;
      lot.version++;
      slot.alreadyCooked = true;
      slot.batchGroupId = null;
      transferred.add(slot.placementId!);
    }
  }
  return transferred;
}

async function storeCookedBatchRemaindersTx(
  tx: Prisma.TransactionClient,
  userId: string,
  planId: string,
  batches: Array<PlanBatchSaveData & { recipeName?: string }>,
) {
  for (const batch of batches) {
    if (!batch.storageRows.some((row) => row.count > 0)) continue;
    const recipeName = batch.recipeName ?? (await tx.recipe.findFirstOrThrow({
      where: { id: batch.recipeId, userId }, select: { name: true },
    })).name;
    for (const row of batch.storageRows) {
      if (row.count < 1) continue;
      const lot = await tx.storedMealLot.create({ data: {
        userId, recipeId: batch.recipeId, sourcePlanId: planId, sourcePlanBatchId: batch.id, count: row.count,
        audienceMembers: { create: [...new Set(row.cookingFamilyMemberIds)].map((familyMemberId) => ({ familyMemberId })) },
      } });
      await tx.storedMealEvent.create({ data: {
        userId, lotId: lot.id, recipeId: batch.recipeId, recipeName,
        type: "CREATED", quantity: row.count, nextCount: row.count,
      } });
    }
  }
}

export async function getPlans(userId: string) {
  return prisma.plan.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, startDate: true, endDate: true },
  });
}

/** Plans overlapping an inclusive UTC date range, oldest first. */
export async function getPlansInPeriod(userId: string, start: Date, end: Date) {
  const endExclusive = new Date(end);
  endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
  return prisma.plan.findMany({
    where: { userId, startDate: { lt: endExclusive }, endDate: { gte: start } },
    orderBy: [{ startDate: "asc" }, { id: "asc" }],
    select: { id: true, startDate: true, endDate: true },
  });
}

/** Plan whose date range contains an entry date; plans never overlap. */
export async function findPlanIdForDateTx(
  tx: Prisma.TransactionClient,
  userId: string,
  date: Date,
): Promise<string | null> {
  const nextDay = new Date(date);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  const plan = await tx.plan.findFirst({
    where: { userId, startDate: { lt: nextDay }, endDate: { gte: date } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true },
  });
  return plan?.id ?? null;
}

/** Dedupes within a single RSC request (e.g. layout + page both need the plan list). */
export const getPlansCached = cache(getPlans);

/** The only plans exposed through the in-product switcher. */
export async function getRecentPlans(userId: string) {
  return prisma.plan.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 5,
    select: { id: true, startDate: true, endDate: true },
  });
}

export const getRecentPlansCached = cache(getRecentPlans);

/** Ownership check for detail pages, including plans outside the switcher window. */
export async function getPlanSummaryById(userId: string, planId: string) {
  return prisma.plan.findFirst({
    where: { id: planId, userId },
    select: { id: true, startDate: true, endDate: true },
  });
}

/**
 * Returns canonical UTC day keys (YYYY-MM-DD) already owned by plans/logs.
 * Used to disable dates in planner create picker before generation/save.
 */
export async function getOccupiedDateKeysForPlanning(userId: string) {
  const [planSlots, logEntries] = await Promise.all([
    prisma.planSlot.findMany({
      where: { plan: { userId } },
      select: { date: true },
      distinct: ["date"],
    }),
    prisma.logEntry.findMany({
      where: { log: { plan: { userId } } },
      select: { date: true },
      distinct: ["date"],
    }),
  ]);

  return [...new Set([...planSlots, ...logEntries].map((row) => toDateKey(row.date)))].sort();
}

export async function getLatestPlanId(userId: string) {
  const plan = await prisma.plan.findFirst({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true },
  });
  return plan?.id ?? null;
}

export async function deletePlanById(userId: string, planId: string) {
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
    const owned = await tx.plan.findFirst({ where: { id: planId, userId }, select: { id: true } });
    if (!owned) throw new Error("PLAN_NOT_FOUND");
    const customSlots = await tx.planSlot.findMany({
      where: { planId, customName: { not: null } },
      select: { id: true, customName: true },
    });
    for (const slot of customSlots) {
      await tx.logEntryRecipe.updateMany({
        where: { planSlotId: slot.id, sourceRecipeId: null, customName: null },
        data: { customName: slot.customName },
      });
    }
    await deleteRollingPlanTx(tx, userId, planId);
    await tx.plan.delete({ where: { id: planId } });
  }, { timeout: 30000 });
}

// Returns unused meals from the four newest plans. Each identity comes from its
// newest source plan so rolling the same meal forward never inflates its count.
export async function getUnusedMealsFromRecentPlans(userId: string): Promise<RollingMealType[]> {
  const [recentPlans, storedLots] = await Promise.all([
    prisma.plan.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 4,
      select: {
        batches: {
          select: {
            recipeId: true,
            recipe: { select: { excludeFromPlanner: true, archivedAt: true } },
            storageRows: { select: { count: true } },
          },
        },
        slots: {
          select: {
            used: true,
            mealType: true,
            recipeId: true,
            customName: true,
            customIngredients: {
              orderBy: { position: "asc" },
              select: { ingredientId: true, unitId: true, amount: true },
            },
            recipe: { select: { excludeFromPlanner: true, archivedAt: true } },
          },
        },
      },
    }),
    prisma.storedMealLot.findMany({
      where: {
        userId,
        recipe: { excludeFromPlanner: false, archivedAt: null },
      },
      select: { recipeId: true, count: true },
    }),
  ]);

  const seenRecipeIds = new Set<string>();
  const seenCustomKeys = new Set<string>();
  const meals: RollingMealType[] = [];

  for (const plan of recentPlans) {
    const recipeCounts = new Map<
      string,
      { unfinishedScheduledMeals: number; storedMeals: number }
    >();
    const customCounts = new Map<
      string,
      {
        mealType: PlannerMealType;
        customMeal: PlanCustomMeal;
        unfinishedScheduledMeals: number;
      }
    >();

    for (const slot of plan.slots) {
      if (slot.recipeId) {
        if (slot.recipe?.excludeFromPlanner || slot.recipe?.archivedAt) continue;
        const state = recipeCounts.get(slot.recipeId) ?? {
          unfinishedScheduledMeals: 0,
          storedMeals: 0,
        };
        if (!slot.used) state.unfinishedScheduledMeals += 1;
        recipeCounts.set(slot.recipeId, state);
        continue;
      }
      if (!slot.customName) continue;
      const customMeal = { name: slot.customName, ingredients: slot.customIngredients };
      const key = getRollingCustomMealKey(slot.mealType, customMeal);
      const existing = customCounts.get(key);
      if (existing) {
        if (!slot.used) existing.unfinishedScheduledMeals += 1;
      } else {
        customCounts.set(key, {
          mealType: slot.mealType,
          customMeal,
          unfinishedScheduledMeals: slot.used ? 0 : 1,
        });
      }
    }

    for (const batch of plan.batches) {
      if (batch.recipe.excludeFromPlanner || batch.recipe.archivedAt) continue;
      const storedMeals = batch.storageRows.reduce((sum, row) => sum + row.count, 0);
      if (storedMeals > 0) {
        const state = recipeCounts.get(batch.recipeId) ?? {
          unfinishedScheduledMeals: 0,
          storedMeals: 0,
        };
        state.storedMeals += storedMeals;
        recipeCounts.set(batch.recipeId, state);
      }
    }

    for (const [recipeId, state] of recipeCounts) {
      if (seenRecipeIds.has(recipeId)) continue;
      seenRecipeIds.add(recipeId);
      const mealsCount = state.unfinishedScheduledMeals + state.storedMeals;
      if (mealsCount > 0) {
        meals.push({
          kind: "recipe",
          recipeId,
          meals: mealsCount,
          alreadyCooked: false,
          source: {
            storedMeals: state.storedMeals,
            unfinishedScheduledMeals: state.unfinishedScheduledMeals,
          },
        });
      }
    }
    for (const [key, entry] of customCounts) {
      if (seenCustomKeys.has(key)) continue;
      seenCustomKeys.add(key);
      if (entry.unfinishedScheduledMeals > 0) {
        meals.push({
          kind: "custom",
          mealType: entry.mealType,
          customMeal: entry.customMeal,
          meals: entry.unfinishedScheduledMeals,
        });
      }
    }
  }

  const storedMealsByRecipeId = new Map<string, number>();
  for (const lot of storedLots) {
    storedMealsByRecipeId.set(
      lot.recipeId,
      (storedMealsByRecipeId.get(lot.recipeId) ?? 0) + lot.count,
    );
  }
  for (const [recipeId, storedMeals] of storedMealsByRecipeId) {
    const existingIndex = meals.findIndex(
      (entry) => entry.kind !== "custom" && entry.recipeId === recipeId,
    );
    if (existingIndex === -1) {
      meals.push({
        kind: "recipe",
        recipeId,
        meals: storedMeals,
        alreadyCooked: false,
        source: { storedMeals, unfinishedScheduledMeals: 0 },
      });
      continue;
    }
    const existing = meals[existingIndex]!;
    if (existing.kind === "custom") continue;
    meals[existingIndex] = {
      ...existing,
      meals: existing.meals + storedMeals,
      source: {
        storedMeals: (existing.source?.storedMeals ?? 0) + storedMeals,
        unfinishedScheduledMeals: existing.source?.unfinishedScheduledMeals ?? 0,
      },
    };
  }

  return meals.toSorted((left, right) => {
    const leftKey = left.kind === "custom" ? `custom:${getRollingCustomMealKey(left.mealType, left.customMeal)}` : `recipe:${left.recipeId}`;
    const rightKey = right.kind === "custom" ? `custom:${getRollingCustomMealKey(right.mealType, right.customMeal)}` : `recipe:${right.recipeId}`;
    return leftKey.localeCompare(rightKey);
  });
}

/** @deprecated Use getUnusedMealsFromRecentPlans for recipe and custom rolling entries. */
export async function getUnusedRecipesFromLatestPlan(userId: string) {
  const latestPlan = await prisma.plan.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      batches: {
        select: {
          recipeId: true,
          recipe: { select: { excludeFromPlanner: true, archivedAt: true } },
          storageRows: { select: { count: true } },
        },
      },
      slots: {
        where: { used: false, recipeId: { not: null } },
        select: {
          recipeId: true,
          recipe: { select: { excludeFromPlanner: true, archivedAt: true } },
        },
      },
    },
  });
  if (!latestPlan) return [];
  const countsById = new Map<string, number>();
  for (const slot of latestPlan.slots) {
    if (slot.recipe?.excludeFromPlanner || slot.recipe?.archivedAt) continue;
    const id = slot.recipeId!;
    countsById.set(id, (countsById.get(id) ?? 0) + 1);
  }
  for (const batch of latestPlan.batches) {
    if (batch.recipe.excludeFromPlanner || batch.recipe.archivedAt) continue;
    const storedMeals = batch.storageRows.reduce((sum, row) => sum + row.count, 0);
    if (storedMeals > 0) countsById.set(batch.recipeId, (countsById.get(batch.recipeId) ?? 0) + storedMeals);
  }
  return Array.from(countsById, ([recipeId, meals]) => ({ recipeId, meals, alreadyCooked: false }));
}

export async function getPlanById(userId: string, planId: string) {
  const plan = await prisma.plan.findFirst({
    where: { id: planId, userId },
    include: {
      audienceMembers: {
        select: { familyMemberId: true },
      },
      slots: {
        include: {
          audienceMembers: {
            select: { familyMemberId: true },
            orderBy: { familyMemberId: "asc" },
          },
          recipe: { include: recipeInclude },
          customIngredients: {
            orderBy: { position: "asc" },
            select: {
              ingredientId: true,
              unitId: true,
              amount: true,
            },
          },
          alternatives: {
            orderBy: { rank: "asc" },
            include: {
              recipe: { include: recipeInclude },
            },
          },
        },
      },
    },
  });

  if (!plan) return null;

  return plan.slots.map((slot) => ({
    id: slot.id,
    placementId: slot.placementId,
    date: slot.date,
    mealType: slot.mealType,
    recipe: slot.recipe,
    customMeal: mapCustomMealFromSlot(slot),
    alternatives: slot.alternatives.map((a) => a.recipe),
    cookingFamilyMemberIds: (slot.audienceMembers ?? []).map(
      (member) => member.familyMemberId,
    ),
    used: slot.used,
    isRolledOver: slot.isRolledOver,
    alreadyCooked: slot.alreadyCooked,
    extraPortions: slot.extraPortions,
    batchGroupId: slot.batchGroupId,
  }));
}

export async function getPlanBatchesById(userId: string, planId: string) {
  const plan = await prisma.plan.findFirst({
    where: { id: planId, userId },
    select: {
      batches: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          recipeId: true,
          storageRows: {
            orderBy: { position: "asc" },
            select: {
              count: true,
              audienceMembers: {
                select: { familyMemberId: true },
                orderBy: { familyMemberId: "asc" },
              },
            },
          },
        },
      },
    },
  });
  if (!plan) return null;
  return plan.batches.map((batch) => ({
    id: batch.id,
    recipeId: batch.recipeId,
    storageRows: batch.storageRows.map((row) => ({
      count: row.count,
      cookingFamilyMemberIds: row.audienceMembers.map(
        (member) => member.familyMemberId,
      ),
    })),
  }));
}

export async function getPlanDateRangeById(userId: string, planId: string) {
  return prisma.plan.findFirst({
    where: { id: planId, userId },
    select: { startDate: true, endDate: true },
  });
}

export type PlannerPoolIngredientRow = {
  ingredientId: string;
  unitId: string;
  amount: number;
};

export type PlannerPoolItem = {
  id: string;
  planSlotId: string;
  date: Date;
  mealType: LogMealType;
  title: string;
  sourceRecipeId: string | null;
  imageUrl: string | null;
  ingredients: PlannerPoolIngredientRow[];
};

export type DateCollisionResult = {
  dates: string[];
  conflictingLogIds: string[];
  conflictingPlanIds: string[];
};

/**
 * Check saved plan dates as well as legacy plan-backed log dates.
 */
export async function findDateCollisionsTx(params: {
  tx: Prisma.TransactionClient;
  userId: string;
  dateKeys: string[];
  excludePlanId?: string;
  excludeLogId?: string;
}): Promise<DateCollisionResult> {
  if (params.dateKeys.length === 0) {
    return {
      dates: [],
      conflictingLogIds: [],
      conflictingPlanIds: [],
    };
  }

  const dates = params.dateKeys.map((key) => new Date(`${key}T00:00:00.000Z`));
  const [slots, entries] = await Promise.all([
    params.tx.planSlot.findMany({
      where: {
        date: { in: dates },
        plan: { userId: params.userId },
        ...(params.excludePlanId ? { planId: { not: params.excludePlanId } } : {}),
      },
      distinct: ["date", "planId"],
      select: { date: true, planId: true },
    }),
    params.tx.logEntry.findMany({
      where: {
        date: { in: dates },
        log: {
          plan: { userId: params.userId },
          ...(params.excludePlanId
            ? { planId: { not: params.excludePlanId } }
            : {}),
        },
        ...(params.excludeLogId ? { NOT: { logId: params.excludeLogId } } : {}),
      },
      select: {
        date: true,
        logId: true,
        log: { select: { planId: true } },
      },
    }),
  ]);

  return {
    dates: [...new Set([...slots, ...entries].map((entry) => toDateKey(entry.date)))].sort(),
    conflictingLogIds: [...new Set(entries.map((entry) => entry.logId))].sort(),
    conflictingPlanIds: [...new Set([
      ...slots.map((slot) => slot.planId),
      ...entries.flatMap((entry) => entry.log.planId ? [entry.log.planId] : []),
    ])].sort(),
  };
}

export async function getPlanForGroceries(userId: string, planId: string) {
  const [plan, familyMembers] = await Promise.all([
    prisma.plan.findFirst({
      where: { id: planId, userId },
      include: {
        batches: {
          include: {
            storageRows: {
              orderBy: { position: "asc" },
              include: { audienceMembers: { select: { familyMemberId: true } } },
            },
          },
        },
        slots: {
          include: {
            audienceMembers: {
              select: { familyMemberId: true },
            },
            recipe: {
              select: {
                name: true,
                servings: true,
                audienceMembers: {
                  select: { familyMemberId: true },
                },
                memberPortions: {
                  select: { familyMemberId: true, multiplier: true },
                },
                ingredients: {
                  select: {
                    id: true,
                    ingredientId: true,
                    amount: true,
                    additionalInfo: true,
                    memberAdjustments: {
                      select: {
                        familyMemberId: true,
                        kind: true,
                        ingredientId: true,
                        amount: true,
                        unitId: true,
                        additionalInfo: true,
                        ingredient: {
                          select: {
                            id: true,
                            name: true,
                            brand: true,
                            descriptor: true,
                            icon: true,
                            supermarketUrl: true,
                            unitConversions: true,
                            category: {
                              select: { id: true, name: true, sortOrder: true },
                            },
                          },
                        },
                        unit: { select: { id: true, name: true } },
                      },
                    },
                    ingredient: {
                      select: {
                        id: true,
                        name: true,
                        brand: true,
                        descriptor: true,
                        icon: true,
                        supermarketUrl: true,
                        unitConversions: true,
                        category: {
                          select: { id: true, name: true, sortOrder: true },
                        },
                      },
                    },
                    unit: { select: { id: true, name: true } },
                  },
                },
              },
            },
            customIngredients: {
              orderBy: { position: "asc" },
              include: {
                ingredient: {
                  select: {
                    id: true,
                    name: true,
                    brand: true,
                    descriptor: true,
                    icon: true,
                    supermarketUrl: true,
                    unitConversions: true,
                    category: {
                      select: { id: true, name: true, sortOrder: true },
                    },
                  },
                },
                unit: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    }),
    prisma.familyMember.findMany({
      where: { userId },
      select: { id: true, isSelf: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  if (!plan) return null;

  return {
    familyMembers,
    batches: plan.batches.map((batch) => ({
      id: batch.id,
      recipeId: batch.recipeId,
      storageRows: batch.storageRows.map((row) => ({
        count: row.count,
        cookingFamilyMemberIds: row.audienceMembers.map((member) => member.familyMemberId),
      })),
    })),
    slots: plan.slots.map((s) => ({
      recipeId: s.recipeId,
      extraPortions: s.extraPortions,
      isRolledOver: s.isRolledOver,
      alreadyCooked: s.alreadyCooked,
      batchGroupId: s.batchGroupId,
      date: s.date.toISOString(),
      cookingFamilyMemberIds: s.audienceMembers.map(
        (member) => member.familyMemberId,
      ),
      recipe: s.recipe,
      customName: s.customName,
      customIngredients: s.customIngredients,
    })),
    startDate: plan.startDate.toISOString(),
    endDate: plan.endDate.toISOString(),
  };
}

export async function createPlan(
  userId: string,
  startDate: Date,
  endDate: Date,
  slots: SlotInputType[],
  batches: PlanBatchSaveData[] = [],
): Promise<
  | {
      type: "success";
      plan: Awaited<ReturnType<typeof prisma.plan.create>>;
    }
  | {
      type: "date_conflict";
      dates: string[];
      conflictingLogIds: string[];
      conflictingPlanIds: string[];
    }
> {
  const now = new Date();
  const uniqueRecipeIds = [
    ...new Set(slots.filter((s) => s.recipe).map((s) => s.recipe!.id)),
  ];

  const result = await prisma.$transaction(async (tx) => {
    const dateKeys = [...new Set(slots.map((slot) => slot.date.toISOString().slice(0, 10)))];
    const dateCollision = await findDateCollisionsTx({
      tx,
      userId,
      dateKeys,
    });
    if (dateCollision.dates.length > 0) {
      return {
        type: "date_conflict" as const,
        dates: dateCollision.dates,
        conflictingLogIds: dateCollision.conflictingLogIds,
        conflictingPlanIds: dateCollision.conflictingPlanIds,
      };
    }
    await assertCatalogIngredients(tx, userId, slots.flatMap((slot) => slot.customMeal?.ingredients.map((row) => row.ingredientId) ?? []));
    await assertOwnedBatchData({
      tx,
      userId,
      slots: slots.map((slot) => ({
        recipeId: slot.recipe?.id ?? null,
        batchGroupId: slot.batchGroupId,
        alreadyCooked: slot.alreadyCooked,
      })),
      batches,
    });

    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
    await ensureRollingLifecycleTx(tx, userId);
    const planId = randomUUID();
    const placements: SlotSaveData[] = slots.map((slot) => ({
      ...slot, placementId: slot.recipe || slot.customMeal ? (slot.placementId ?? randomUUID()) : null,
      recipeId: slot.customMeal ? null : (slot.recipe?.id ?? null),
      alternativeRecipeIds: slot.alternatives.map((recipe) => recipe.id),
      cookingFamilyMemberIds: slot.cookingFamilyMemberIds ?? [],
    }));
    await transferStoredMealsTx(tx, userId, planId, placements);
    const resolvedBatchIds = batches.filter((batch) => {
      const indices = slots.flatMap((slot, index) => slot.batchGroupId === batch.id && slot.recipe?.id === batch.recipeId ? [index] : []);
      return indices.length > 0 && indices.every((index) => placements[index]!.alreadyCooked && !placements[index]!.batchGroupId);
    }).map((batch) => batch.id);
    const convertedBatchIds = batches.filter((batch) => {
      if (resolvedBatchIds.includes(batch.id)) return false;
      const members = placements.filter((slot) => slot.batchGroupId === batch.id && slot.recipeId === batch.recipeId);
      return members.length > 0 && members.every((slot) => slot.used);
    }).map((batch) => batch.id);
    const completedBatchIds = [...new Set([...resolvedBatchIds, ...convertedBatchIds])];
    const createdPlan = await tx.plan.create({
      data: {
        id: planId,
        userId,
        startDate,
        endDate,
        audienceMembers: {
          create: [
            ...new Set([
              ...slots.flatMap((slot) => slot.cookingFamilyMemberIds ?? []),
              ...batches.flatMap((batch) =>
                batch.storageRows.flatMap(
                  (row) => row.cookingFamilyMemberIds,
                ),
              ),
            ]),
          ].map((familyMemberId) => ({ familyMemberId })),
        },
        slots: {
          create: slots.map((s, index) => slotInputToCreateData({
            ...s, placementId: placements[index]!.placementId,
            alreadyCooked: placements[index]!.alreadyCooked,
            batchGroupId: placements[index]!.batchGroupId,
          })),
        },
        resolvedBatchRemainders: {
          create: resolvedBatchIds.map((batchId) => ({ batchId })),
        },
        batches: {
          create: batches.map((batch) => batchSaveDataToCreateData(
            completedBatchIds.includes(batch.id) ? { ...batch, storageRows: [] } : batch,
          )),
        },
      },
      include: { slots: true },
    });
    await syncRollingPlanTx(tx, userId, planId, placements, batches, {
      create: true, startDate, convertedBatchIds, resolvedBatchIds: completedBatchIds,
    });
    await storeCookedBatchRemaindersTx(tx, userId, planId, batches.filter((batch) => convertedBatchIds.includes(batch.id)));
    if (convertedBatchIds.length > 0) {
      await tx.planBatchRemainderResolution.createMany({ data: convertedBatchIds.map((batchId) => ({ planId, batchId })) });
    }
    return { type: "success" as const, plan: createdPlan };
  }, { timeout: 30000 });

  if (result.type === "date_conflict") {
    return result;
  }

  if (uniqueRecipeIds.length > 0) {
    await prisma.recipe.updateMany({
      where: { userId, id: { in: uniqueRecipeIds } },
      data: { lastUsedInPlanner: now },
    });
  }

  return result;
}

function toLogMealType(mealType: PlannerMealType): LogMealType {
  if (mealType === PlannerMealType.BREAKFAST) return LogMealType.BREAKFAST;
  if (mealType === PlannerMealType.LUNCH) return LogMealType.LUNCH;
  return LogMealType.DINNER;
}

export async function createBaselineLogTx(
  tx: Prisma.TransactionClient,
  userId: string,
  planId: string,
  slots: SlotInputType[],
) {
  const log = await tx.log.create({
    data: { userId, planId },
    select: { id: true },
  });

  const cookingFamilyMemberIds = [
    ...new Set(slots.flatMap((slot) => slot.cookingFamilyMemberIds ?? [])),
  ];
  // One log entry per plan slot per cooking member, plus one snack row per plan day.
  const familyMembers = await tx.familyMember.findMany({
    where: { userId, id: { in: cookingFamilyMemberIds } },
    select: { id: true },
    orderBy: { sortOrder: "asc" },
  });
  const uniqueDatesByKey = new Map<string, Date>();
  for (const slot of slots) {
    const dateKey = slot.date.toISOString().slice(0, 10);
    if (!uniqueDatesByKey.has(dateKey)) {
      uniqueDatesByKey.set(dateKey, slot.date);
    }
  }
  const uniquePlanDates = [...uniqueDatesByKey.values()];

  for (const familyMember of familyMembers) {
    for (const slot of slots) {
      const slotAudienceIds = slot.cookingFamilyMemberIds ?? [];
      if (!slotAudienceIds.includes(familyMember.id)) {
        continue;
      }
      await tx.logEntry.create({
        data: {
          logId: log.id,
          date: slot.date,
          mealType: toLogMealType(slot.mealType),
          familyMemberId: familyMember.id,
        },
      });
    }
    for (const date of uniquePlanDates) {
      await tx.logEntry.upsert({
        where: {
          logId_date_mealType_familyMemberId: {
            logId: log.id,
            date,
            mealType: LogMealType.SNACK,
            familyMemberId: familyMember.id,
          },
        },
        update: {},
        create: {
          logId: log.id,
          date,
          mealType: LogMealType.SNACK,
          familyMemberId: familyMember.id,
        },
      });
    }
  }

  return log.id;
}

/** Plan slot IDs this family member has already logged for the plan. */
export async function getPlanSlotIdsLinkedToMember(params: {
  planId: string;
  familyMemberId: string;
  tx?: Prisma.TransactionClient;
}): Promise<Set<string>> {
  const client = params.tx ?? prisma;
  const rows = await client.logEntryRecipe.findMany({
    where: {
      // Match by the slot's plan, not the entry's log: global logs store plan-day
      // entries in the primary journal, which has no plan.
      planSlot: { planId: params.planId },
      entry: { familyMemberId: params.familyMemberId },
    },
    select: { planSlotId: true },
  });
  return new Set(
    rows
      .map((row) => row.planSlotId)
      .filter((id): id is string => id != null),
  );
}

/** Track-tab guard: slot must not be Manage-skipped and not already logged by this person. */
export async function assertPlanSlotAvailableForMemberTx(params: {
  tx: Prisma.TransactionClient;
  planId: string;
  planSlotId: string;
  familyMemberId: string;
}): Promise<void> {
  const slot = await params.tx.planSlot.findFirst({
    where: {
      id: params.planSlotId,
      planId: params.planId,
    },
    select: { id: true, used: true },
  });
  if (!slot || slot.used) {
    throw new Error("NO_UNUSED_PLAN_SLOT");
  }

  const alreadyLinked = await params.tx.logEntryRecipe.findFirst({
    where: {
      planSlotId: params.planSlotId,
      entry: { familyMemberId: params.familyMemberId },
    },
    select: { id: true },
  });
  if (alreadyLinked) {
    throw new Error("NO_UNUSED_PLAN_SLOT");
  }
}

export async function getPlannerPoolItemsForPlan(params: {
  userId: string;
  planId: string;
  familyMemberId: string;
}): Promise<PlannerPoolItem[]> {
  const [slots, familyMembers, linkedSlotIds] = await Promise.all([
    getPlanById(params.userId, params.planId),
    prisma.familyMember.findMany({
      where: { userId: params.userId },
      select: { id: true, isSelf: true },
      orderBy: { sortOrder: "asc" },
    }),
    getPlanSlotIdsLinkedToMember({
      planId: params.planId,
      familyMemberId: params.familyMemberId,
    }),
  ]);
  if (!slots) return [];

  // Pool = Manage-tab skips (global `used`) plus per-person log linkage.
  // Only slots this member is assigned to eat appear (hide unassigned meals).
  const items: PlannerPoolItem[] = [];
  for (const slot of slots) {
    if (slot.used) {
      continue;
    }

    if (slot.id && linkedSlotIds.has(slot.id)) {
      continue;
    }

    // Member must be an assigned eater on this slot to see it in their pool.
    if (!slot.cookingFamilyMemberIds?.includes(params.familyMemberId)) {
      continue;
    }

    const hasRecipe = slot.recipe != null;
    const hasCustom = slot.customMeal != null;
    if (!hasRecipe && !hasCustom) {
      continue;
    }

    if (!slot.id) {
      continue;
    }

    const mealType = toLogMealType(slot.mealType);

    if (hasRecipe && slot.recipe) {
      items.push({
        id: `plan-${slot.id}`,
        planSlotId: slot.id,
        date: slot.date,
        mealType,
        title: slot.recipe.name,
        sourceRecipeId: slot.recipe.id,
        imageUrl: getRecipeDisplayImageUrl(slot.recipe.images),
        ingredients: resolveRecipeIngredientRowsForMember({
          recipeIngredients: slot.recipe.ingredients.map((ri) => ({
            id: ri.id,
            ingredientId: ri.ingredientId,
            amount: ri.amount,
            unit: ri.unit ? { id: ri.unit.id } : ri.unitId ? { id: ri.unitId } : null,
            additionalInfo: ri.additionalInfo,
            memberAdjustments: ri.memberAdjustments,
          })),
          familyMemberId: params.familyMemberId,
          recipeServings: slot.recipe.servings,
          familyMembers,
          memberPortions: slot.recipe.memberPortions ?? [],
          audienceMemberIds: (slot.recipe.audienceMembers ?? []).map(
            (member) => member.familyMemberId,
          ),
          cookingFamilyMemberIds: slot.cookingFamilyMemberIds,
        }),
      });
      continue;
    }

    if (hasCustom && slot.customMeal) {
      // Equal-split the fixed custom meal total across assigned eaters for this person's log line.
      const eaterCount = slot.cookingFamilyMemberIds?.length ?? 0;
      items.push({
        id: `plan-${slot.id}`,
        planSlotId: slot.id,
        date: slot.date,
        mealType,
        title: slot.customMeal.name,
        sourceRecipeId: null,
        imageUrl: null,
        ingredients:
          eaterCount <= 0
            ? []
            : slot.customMeal.ingredients
                .filter(
                  (row): row is PlannerPoolIngredientRow =>
                    row.ingredientId != null &&
                    row.unitId != null &&
                    row.amount != null &&
                    row.amount > 0,
                )
                .map((row) => ({
                  ingredientId: row.ingredientId,
                  unitId: row.unitId!,
                  amount: Math.round((row.amount! / eaterCount) * 1000) / 1000,
                })),
      });
    }
  }

  return items.sort((a, b) => {
    const dayCmp = a.date.toISOString().localeCompare(b.date.toISOString());
    if (dayCmp !== 0) return dayCmp;
    return a.mealType.localeCompare(b.mealType);
  });
}

/** FIFO plan slot for recipe-page add-to-log; per-person, does not toggle global `used`. */
export async function reserveNextUnusedPlanSlotTx(params: {
  tx: Prisma.TransactionClient;
  planId: string;
  recipeId: string;
  familyMemberId: string;
}): Promise<string | null> {
  const linkedSlotIds = await getPlanSlotIdsLinkedToMember({
    planId: params.planId,
    familyMemberId: params.familyMemberId,
    tx: params.tx,
  });

  const slot = await params.tx.planSlot.findFirst({
    where: {
      planId: params.planId,
      recipeId: params.recipeId,
      used: false,
      ...(linkedSlotIds.size > 0 ? { id: { notIn: [...linkedSlotIds] } } : {}),
    },
    orderBy: [{ date: "asc" }, { mealType: "asc" }, { id: "asc" }],
    select: { id: true },
  });

  return slot?.id ?? null;
}

/** FIFO for plan idea meals (custom name only); per-person, does not toggle global `used`. */
export async function reserveNextUnusedPlanSlotByCustomNameTx(params: {
  tx: Prisma.TransactionClient;
  planId: string;
  customName: string;
  familyMemberId: string;
}): Promise<string | null> {
  const linkedSlotIds = await getPlanSlotIdsLinkedToMember({
    planId: params.planId,
    familyMemberId: params.familyMemberId,
    tx: params.tx,
  });

  const slot = await params.tx.planSlot.findFirst({
    where: {
      planId: params.planId,
      recipeId: null,
      customName: params.customName,
      used: false,
      ...(linkedSlotIds.size > 0 ? { id: { notIn: [...linkedSlotIds] } } : {}),
    },
    orderBy: [{ date: "asc" }, { mealType: "asc" }, { id: "asc" }],
    select: { id: true },
  });

  return slot?.id ?? null;
}

type PlanSyncImpact = {
  impactedDates: string[];
  impactedLogMealsCount: number;
  impactedPlanMealsCount: number;
  impactedPresetConsumptionsCount: number;
};

export type UpdatePlanResult =
  | { type: "success"; version: number }
  | { type: "version_conflict" }
  | {
      type: "date_conflict";
      dates: string[];
      conflictingLogIds: string[];
      conflictingPlanIds: string[];
    }
  | ({ type: "sync_conflict" } & PlanSyncImpact);

type UpdatePlanOptions = {
  expectedVersion?: number;
  // Force applying a destructive sync after explicit user confirmation.
  forceDestructiveSync?: boolean;
};

function toDateKey(value: Date | string): string {
  return new Date(value).toISOString().slice(0, 10);
}

export async function updatePlan(
  userId: string,
  planId: string,
  slots: SlotSaveData[],
  options: UpdatePlanOptions = {},
  batches: PlanBatchSaveData[] = [],
): Promise<UpdatePlanResult> {
  if (!Number.isSafeInteger(options.expectedVersion) || options.expectedVersion! < 0 || options.expectedVersion! >= 2147483647) {
    throw new Error("INVALID_PLAN_VERSION");
  }
  const expectedVersion = options.expectedVersion!;
  const now = new Date();
  const uniqueRecipeIds = [
    ...new Set(slots.filter((s) => s.recipeId).map((s) => s.recipeId!)),
  ];

  const dates = slots.map((s) => new Date(s.date).getTime());
  const startDate = new Date(Math.min(...dates));
  const endDate = new Date(Math.max(...dates));
  const nextDateKeys = new Set(slots.map((slot) => toDateKey(slot.date)));
  const forceDestructiveSync = options.forceDestructiveSync ?? false;

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
    await ensureRollingLifecycleTx(tx, userId);
    const claimed = await tx.plan.updateMany({
      where: { id: planId, userId, version: expectedVersion },
      data: { version: { increment: 1 } },
    });
    if (claimed.count !== 1) return { type: "version_conflict" as const };
    const existingPlan = await tx.plan.findFirst({
      where: { id: planId, userId },
      include: {
        log: { select: { id: true } },
        resolvedBatchRemainders: { select: { batchId: true } },
        batches: {
          include: {
            recipe: { select: { name: true } },
            storageRows: {
              include: { audienceMembers: { select: { familyMemberId: true } } },
            },
          },
        },
        slots: {
          select: {
            id: true,
            placementId: true,
            date: true,
            mealType: true,
            recipeId: true,
            customName: true,
            used: true,
            alreadyCooked: true,
            isRolledOver: true,
            batchGroupId: true,
            customIngredients: {
              select: { ingredientId: true, unitId: true, amount: true },
            },
          },
        },
      },
    });
    if (!existingPlan) {
      throw new Error("PLAN_NOT_FOUND");
    }
    await assertCatalogIngredients(tx, userId, slots.flatMap((slot) => slot.customMeal?.ingredients.map((row) => row.ingredientId) ?? []));
    await assertOwnedBatchData({ tx, userId, slots, batches });

    const existingDateKeys = new Set(existingPlan.slots.map((slot) => toDateKey(slot.date)));
    const removedDateKeys = [...existingDateKeys].filter((dateKey) => !nextDateKeys.has(dateKey)).sort();
    const addedDateKeys = [...nextDateKeys].filter((dateKey) => !existingDateKeys.has(dateKey)).sort();

    // Block extending a plan into dates already owned by another plan/log pair.
    const dateCollision = await findDateCollisionsTx({
      tx,
      userId,
      dateKeys: addedDateKeys,
      excludePlanId: planId,
    });
    if (dateCollision.dates.length > 0) {
      await tx.plan.update({ where: { id: planId }, data: { version: expectedVersion } });
      return {
        type: "date_conflict" as const,
        dates: dateCollision.dates,
        conflictingLogIds: dateCollision.conflictingLogIds,
        conflictingPlanIds: dateCollision.conflictingPlanIds,
      };
    }

    const impactedPlanMealsCount = existingPlan.slots.filter(
      (slot) =>
        removedDateKeys.includes(toDateKey(slot.date)) &&
        (slot.recipeId != null || slot.customName != null),
    ).length;

    const impactedLogMealsCount = 0;
    const impactedPresetConsumptionsCount = 0;

    if ((impactedPlanMealsCount > 0 || impactedLogMealsCount > 0 || impactedPresetConsumptionsCount > 0) && !forceDestructiveSync) {
      await tx.plan.update({ where: { id: planId }, data: { version: expectedVersion } });
      return {
        type: "sync_conflict" as const,
        impactedDates: removedDateKeys,
        impactedLogMealsCount,
        impactedPlanMealsCount,
        impactedPresetConsumptionsCount,
      };
    }

    const matchedIds = new Set<string>();
    const incomingPlacementIds = slots.flatMap((slot) => slot.placementId ? [slot.placementId] : []);
    if (new Set(incomingPlacementIds).size !== incomingPlacementIds.length) throw new Error("DUPLICATE_PLACEMENT_ID");
    const existingById = new Map(existingPlan.slots.filter((slot) => slot.placementId).map((slot) => [slot.placementId!, slot]));
    const resolvedSlots = slots.map((slot) => {
      const sameMeal = (existing: typeof existingPlan.slots[number]) =>
        slot.recipeId ? existing.recipeId === slot.recipeId && !slot.customMeal :
          !!slot.customMeal && !existing.recipeId && existing.customName === slot.customMeal.name;
      let existing = slot.placementId ? existingById.get(slot.placementId) : undefined;
      if (existing && !sameMeal(existing)) throw new Error("PLACEMENT_ID_MEAL_MISMATCH");
      if (!existing && !slot.placementId) {
        existing = existingPlan.slots.find((candidate) =>
          !matchedIds.has(candidate.placementId ?? candidate.id) &&
          toDateKey(candidate.date) === toDateKey(slot.date) && candidate.mealType === slot.mealType && sameMeal(candidate));
      }
      if (existing) matchedIds.add(existing.placementId ?? existing.id);
      return {
        ...slot,
        placementId: slot.recipeId || slot.customMeal ? (slot.placementId ?? existing?.placementId ?? randomUUID()) : null,
        alreadyCooked: existing?.alreadyCooked || slot.alreadyCooked,
        batchGroupId: existing?.alreadyCooked && !existing.batchGroupId ? null : slot.batchGroupId,
        isNewPlacement: !existing,
      };
    });
    await transferStoredMealsTx(tx, userId, planId, resolvedSlots.filter((slot) => slot.isNewPlacement));

    // Convert only after all conflict returns, which otherwise commit the transaction.
    const resolvedBatchIds = new Set((existingPlan.resolvedBatchRemainders ?? []).map((resolution) => resolution.batchId));
    const allStoredBatchIds = new Set(batches.filter((batch) => {
      const indices = slots.flatMap((slot, index) => slot.batchGroupId === batch.id && slot.recipeId === batch.recipeId ? [index] : []);
      return indices.length > 0 && indices.every((index) => resolvedSlots[index]!.alreadyCooked && !resolvedSlots[index]!.batchGroupId);
    }).map((batch) => batch.id));
    for (const batch of existingPlan.batches) {
      const indices = slots.flatMap((slot, index) => slot.batchGroupId === batch.id && slot.recipeId === batch.recipeId ? [index] : []);
      if (indices.length > 0 && indices.every((index) => resolvedSlots[index]!.alreadyCooked && !resolvedSlots[index]!.batchGroupId)) allStoredBatchIds.add(batch.id);
    }
    const persistedBatches = existingPlan.batches.map((batch) => ({
      id: batch.id,
      recipeId: batch.recipeId,
      storageRows: batch.storageRows.map((row) => ({
        count: row.count,
        cookingFamilyMemberIds: row.audienceMembers.map((member) => member.familyMemberId),
      })),
    }));
    const lifecycleBatches = await reconcileRollingBatchRemaindersTx(tx, userId, planId, [
      ...batches,
      ...persistedBatches.filter((batch) => !batches.some((incoming) => incoming.id === batch.id) &&
        (resolvedBatchIds.has(batch.id) || slots.some((slot) => slot.batchGroupId === batch.id && slot.recipeId === batch.recipeId) ||
          !existingPlan.slots.some((slot) => slot.batchGroupId === batch.id && slot.recipeId === batch.recipeId))),
    ], persistedBatches);
    const convertedBatchIds = new Set(
      lifecycleBatches.flatMap((batch) => {
        if (resolvedBatchIds.has(batch.id) || allStoredBatchIds.has(batch.id)) return [];
        const incomingSlots = resolvedSlots.filter(
          (slot) => slot.batchGroupId === batch.id && slot.recipeId === batch.recipeId,
        );
        const existingSlots = existingPlan.slots.filter(
          (slot) => slot.batchGroupId === batch.id && slot.recipeId === batch.recipeId,
        );
        return incomingSlots.length > 0 &&
          incomingSlots.every((slot) => slot.used) &&
          (existingSlots.length === 0 || existingSlots.some((slot) => !slot.used))
          ? [batch.id]
          : [];
      }),
    );
    await verifyRollingBatchAssignmentsTx(tx, userId, planId, [...convertedBatchIds]);
    await syncRollingPlanTx(tx, userId, planId, resolvedSlots, lifecycleBatches, {
      startDate,
      convertedBatchIds: [...convertedBatchIds],
      resolvedBatchIds: [...new Set([...resolvedBatchIds, ...allStoredBatchIds, ...convertedBatchIds])],
    });
    await storeCookedBatchRemaindersTx(tx, userId, planId, lifecycleBatches
      .filter((batch) => convertedBatchIds.has(batch.id))
      .map((batch) => ({ ...batch, recipeName: existingPlan.batches.find((existing) => existing.id === batch.id)?.recipe.name })));
    const newlyResolvedBatchIds = [...new Set([...convertedBatchIds, ...allStoredBatchIds])].filter((id) => !resolvedBatchIds.has(id));
    if (newlyResolvedBatchIds.length > 0) {
      await tx.planBatchRemainderResolution.createMany({ data: newlyResolvedBatchIds.map((batchId) => ({ planId, batchId })), skipDuplicates: true });
    }
    for (const id of newlyResolvedBatchIds) resolvedBatchIds.add(id);
    const batchesForSave = lifecycleBatches.map((batch) =>
      resolvedBatchIds.has(batch.id) ? { ...batch, storageRows: [] } : batch,
    );

    // Empty/omitted UI batch payloads must not erase shipped storage data.
    const preservedBatches = existingPlan.batches.filter((batch) =>
      !batches.some((incoming) => incoming.id === batch.id) && !resolvedBatchIds.has(batch.id) &&
      batchesForSave.some((candidate) => candidate.id === batch.id && candidate === persistedBatches.find((prior) => prior.id === batch.id)),
    );
    const preservedBatchIds = preservedBatches.map((batch) => batch.id);
    const batchesToCreate = batchesForSave.filter((batch) => !preservedBatchIds.includes(batch.id));
    const linkedRecipes = await tx.logEntryRecipe.findMany({
      where: { planSlot: { planId } },
      select: { id: true, planSlotId: true },
    });
    for (const slot of existingPlan.slots) {
      if (!slot.customName) continue;
      await tx.logEntryRecipe.updateMany({
        where: { planSlotId: slot.id, sourceRecipeId: null, customName: null },
        data: { customName: slot.customName },
      });
    }
    await tx.planSlotAlternative.deleteMany({ where: { planSlot: { planId } } });
    await tx.planSlot.deleteMany({ where: { planId } });
    await tx.planBatch.deleteMany({
      where: { planId, id: { notIn: preservedBatchIds } },
    });

    const planAudienceIds = [
      ...new Set([
        ...slots.flatMap((slot) => slot.cookingFamilyMemberIds ?? []),
        ...batchesForSave.flatMap((batch) =>
          batch.storageRows.flatMap((row) => row.cookingFamilyMemberIds),
        ),
        ...preservedBatches.flatMap((batch) =>
          batch.storageRows.flatMap((row) =>
            row.audienceMembers.map((member) => member.familyMemberId),
          ),
        ),
      ]),
    ];

    await tx.planAudienceMember.deleteMany({ where: { planId } });

    const savedPlan = await tx.plan.update({
      where: { id: planId },
      data: {
        startDate,
        endDate,
        audienceMembers: {
          create: planAudienceIds.map((familyMemberId) => ({ familyMemberId })),
        },
        slots: {
          create: resolvedSlots.map((s) => slotSaveDataToCreateData(s)),
        },
        batches: {
          create: batchesToCreate.map(batchSaveDataToCreateData),
        },
      },
      include: { slots: true },
    });

    for (const link of linkedRecipes) {
      const oldSlot = existingPlan.slots.find((slot) => slot.id === link.planSlotId);
      if (!oldSlot) continue;
      const matchesLegacy = (slot: Pick<typeof oldSlot, "date" | "mealType" | "recipeId" | "customName">) =>
        toDateKey(slot.date) === toDateKey(oldSlot.date) && slot.mealType === oldSlot.mealType &&
        (oldSlot.recipeId ? slot.recipeId === oldSlot.recipeId : !!oldSlot.customName && slot.customName === oldSlot.customName);
      const legacyMatches = oldSlot.placementId ? [] : savedPlan.slots.filter(matchesLegacy);
      const priorMatches = oldSlot.placementId ? [] : existingPlan.slots.filter((slot) =>
        !slot.placementId && matchesLegacy(slot));
      const incomingMatches = oldSlot.placementId ? [] : slots.filter((slot) =>
        !slot.placementId && toDateKey(slot.date) === toDateKey(oldSlot.date) && slot.mealType === oldSlot.mealType &&
        (oldSlot.recipeId ? slot.recipeId === oldSlot.recipeId && !slot.customMeal :
          !!oldSlot.customName && !slot.recipeId && slot.customMeal?.name === oldSlot.customName));
      const replacement = oldSlot.placementId
        ? savedPlan.slots.find((slot) => slot.placementId === oldSlot.placementId)
        : legacyMatches.length === 1 && priorMatches.length === 1 && incomingMatches.length === 1 ? legacyMatches[0] : undefined;
      if (replacement) {
        await tx.logEntryRecipe.update({ where: { id: link.id }, data: { planSlotId: replacement.id } });
      }
    }

    if (existingPlan.log) {
      const logId = existingPlan.log.id;

      const journalEntries = addedDateKeys.length === 0 ? [] : await tx.logEntry.findMany({
        where: {
          date: { in: addedDateKeys.map((dateKey) => new Date(`${dateKey}T00:00:00.000Z`)) },
          log: { userId, planId: null },
        },
        select: { date: true },
      });
      const journalDateKeys = new Set(journalEntries.map((entry) => toDateKey(entry.date)));

      // New dates: only create LogEntry rows for members assigned as eaters on each slot
      // (matches createBaselineLogTx). SNACK only for members assigned to ≥1 meal that day.
      for (const dateKey of addedDateKeys) {
        if (journalDateKeys.has(dateKey)) continue;
        const date = new Date(`${dateKey}T00:00:00.000Z`);
        const daySlots = slots.filter((slot) => toDateKey(slot.date) === dateKey);
        const snackMemberIds = new Set<string>();

        for (const slot of daySlots) {
          const mealType = toLogMealType(slot.mealType);
          const audienceIds = [...new Set(slot.cookingFamilyMemberIds ?? [])];
          for (const familyMemberId of audienceIds) {
            snackMemberIds.add(familyMemberId);
            await tx.logEntry.upsert({
              where: {
                logId_date_mealType_familyMemberId: {
                  logId,
                  date,
                  mealType,
                  familyMemberId,
                },
              },
              update: {},
              create: {
                logId,
                date,
                mealType,
                familyMemberId,
              },
            });
          }
        }

        for (const familyMemberId of snackMemberIds) {
          await tx.logEntry.upsert({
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
    }

    return { type: "success" as const, version: expectedVersion + 1 };
  }, { timeout: 15000 });

  if (result.type !== "success") {
    return result;
  }

  if (uniqueRecipeIds.length > 0) {
    await prisma.recipe.updateMany({
      where: { userId, id: { in: uniqueRecipeIds } },
      data: { lastUsedInPlanner: now },
    });
  }

  return result;
}

export async function generateBaselineLogForPlan(
  userId: string,
  planId: string,
): Promise<
  | { type: "success"; logId: string }
  | { type: "date_conflict"; dates: string[] }
  | { type: "already_exists"; logId: string }
> {
  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
      const plan = await tx.plan.findFirst({
        where: { id: planId, userId },
        select: { log: { select: { id: true } }, slots: { select: {
          date: true, mealType: true, audienceMembers: { select: { familyMemberId: true } },
        } } },
      });
      if (!plan) throw new Error("PLAN_NOT_FOUND");
      if (plan.log) return { type: "already_exists" as const, logId: plan.log.id };

      const slots: SlotInputType[] = plan.slots.map((slot) => ({
        date: slot.date, mealType: slot.mealType, recipe: null, customMeal: null,
        alternatives: [], used: false,
        cookingFamilyMemberIds: slot.audienceMembers.map((member) => member.familyMemberId),
      }));
      const dates = [...new Set(slots.map((slot) => toDateKey(slot.date)))];
      const existingEntries = await tx.logEntry.findMany({
        where: { log: { userId }, date: { in: dates.map((date) => new Date(`${date}T00:00:00.000Z`)) } },
        select: { date: true },
      });
      const conflictDates = [...new Set(existingEntries.map((entry) => toDateKey(entry.date)))].sort();
      if (conflictDates.length > 0) return { type: "date_conflict" as const, dates: conflictDates };
      const logId = await createBaselineLogTx(tx, userId, planId, slots);
      return { type: "success" as const, logId };
    }, { timeout: 30000 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const fallback = await prisma.log.findUnique({
        where: { planId },
        select: { id: true },
      });

      if (fallback) {
        return { type: "already_exists", logId: fallback.id };
      }
    }

    throw error;
  }
}
