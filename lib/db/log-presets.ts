import { Prisma } from "@/src/generated/client";
import { prisma } from "./index";
import { ingredientVisibilityWhere } from "./ingredient-visibility";
import {
  EXTRAS_MAX_COUNT,
  createLogPresetSnapshot,
  parseLogPresetSnapshot,
  planPresetStep,
  type DeletedPresetRef,
  type ExtrasSelectionRow,
  type LogPresetConsumptionData,
  type LogPresetDefinition,
} from "@/lib/log/presets";
import type {
  CreateLogPresetInput,
  DeleteLogPresetInput,
  SaveLogExtrasSelectionInput,
  StepLogPresetCountInput,
  UpdateLogPresetInput,
} from "@/lib/validations/log-preset";

function dateForKey(dateKey: string) {
  return new Date(`${dateKey}T00:00:00.000Z`);
}

function definitionData(preset: {
  id: string;
  name: string;
  revision: number;
  ingredients: Array<{ ingredientId: string; unitId: string; amount: number }>;
}): LogPresetDefinition {
  return {
    id: preset.id,
    name: preset.name,
    revision: preset.revision,
    ingredients: preset.ingredients.map(({ ingredientId, unitId, amount }) => ({ ingredientId, unitId, amount })),
  };
}

function consumptionData(row: {
  id: string;
  date: Date;
  presetId: string;
  presetRevision: number;
  count: number;
  version: number;
  snapshot: Prisma.JsonValue;
}): LogPresetConsumptionData {
  return {
    id: row.id,
    dateKey: row.date.toISOString().slice(0, 10),
    presetId: row.presetId,
    presetRevision: row.presetRevision,
    count: row.count,
    version: row.version,
    snapshot: parseLogPresetSnapshot(row.snapshot),
  };
}

async function assertSupportedVisibleRows(
  tx: Prisma.TransactionClient,
  userId: string,
  rows: Array<{ ingredientId: string; unitId: string }>,
) {
  const ingredientIds = [...new Set(rows.map((row) => row.ingredientId))];
  const ingredients = await tx.ingredient.findMany({
    where: { AND: [{ id: { in: ingredientIds } }, ingredientVisibilityWhere(userId)] },
    select: { id: true, unitConversions: { select: { unitId: true } } },
  });
  const byId = new Map(ingredients.map((ingredient) => [ingredient.id, ingredient]));
  for (const row of rows) {
    const ingredient = byId.get(row.ingredientId);
    if (!ingredient || !ingredient.unitConversions.some((conversion) => conversion.unitId === row.unitId)) {
      throw new Error("PRESET_INGREDIENT_OR_UNIT_NOT_FOUND");
    }
  }
}

export async function listLogPresets(userId: string): Promise<LogPresetDefinition[]> {
  const presets = await prisma.logPreset.findMany({
    where: { userId, deletedAt: null },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    include: { ingredients: { orderBy: { position: "asc" } } },
  });
  return presets.map(definitionData);
}

export async function createLogPreset(userId: string, input: CreateLogPresetInput): Promise<LogPresetDefinition> {
  return prisma.$transaction(async (tx) => {
    await assertSupportedVisibleRows(tx, userId, input.ingredients);
    const preset = await tx.logPreset.create({
      data: {
        userId,
        name: input.name,
        ingredients: { create: input.ingredients.map((row, position) => ({ ...row, position })) },
      },
      include: { ingredients: { orderBy: { position: "asc" } } },
    });
    return definitionData(preset);
  });
}

export async function updateLogPreset(userId: string, input: UpdateLogPresetInput): Promise<LogPresetDefinition> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.logPreset.findFirst({
      where: { id: input.presetId, userId, deletedAt: null },
      include: { ingredients: { orderBy: { position: "asc" } } },
    });
    if (!existing) throw new Error("PRESET_NOT_FOUND");
    if (existing.revision !== input.expectedRevision) throw new Error("PRESET_CONFLICT");
    const unchanged = existing.name === input.name && existing.ingredients.length === input.ingredients.length &&
      existing.ingredients.every((row, position) => row.ingredientId === input.ingredients[position]?.ingredientId && row.unitId === input.ingredients[position]?.unitId && row.amount === input.ingredients[position]?.amount);
    if (unchanged) return definitionData(existing);

    await assertSupportedVisibleRows(tx, userId, input.ingredients);
    const claimed = await tx.logPreset.updateMany({
      where: { id: input.presetId, userId, deletedAt: null, revision: input.expectedRevision },
      data: { revision: { increment: 1 }, name: input.name },
    });
    if (claimed.count !== 1) throw new Error("PRESET_CONFLICT");
    await tx.logPresetIngredient.deleteMany({ where: { presetId: input.presetId } });
    await tx.logPresetIngredient.createMany({
      data: input.ingredients.map((row, position) => ({ presetId: input.presetId, ...row, position })),
    });
    const updated = await tx.logPreset.findUniqueOrThrow({
      where: { id: input.presetId },
      include: { ingredients: { orderBy: { position: "asc" } } },
    });
    return definitionData(updated);
  });
}

export async function deleteLogPreset(userId: string, input: DeleteLogPresetInput): Promise<string> {
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.logPreset.updateMany({
      where: { id: input.presetId, userId, deletedAt: null, revision: input.expectedRevision },
      data: { deletedAt: new Date(), revision: { increment: 1 } },
    });
    if (claimed.count !== 1) throw new Error("PRESET_CONFLICT");
    await tx.logPresetIngredient.deleteMany({ where: { presetId: input.presetId } });
    return input.presetId;
  });
}

export async function getLogPresetConsumptions(
  userId: string,
  input: { logId: string; familyMemberId: string },
): Promise<LogPresetConsumptionData[]> {
  const member = await prisma.familyMember.findFirst({ where: { id: input.familyMemberId, userId }, select: { id: true } });
  if (!member) throw new Error("PRESET_NOT_FOUND");
  const rows = await prisma.logPresetConsumption.findMany({
    where: { logId: input.logId, familyMemberId: input.familyMemberId, log: { userId } },
    orderBy: [{ date: "asc" }, { presetId: "asc" }, { presetRevision: "asc" }],
  });
  return rows.map(consumptionData);
}

/**
 * Applies one +1/−1 tap. Every write is a single guarded statement (never below 0, never above
 * the maximum), so rapid or overlapping taps all land. Returns the changed row, or null when the
 * tap had nothing to change.
 */
export async function stepLogPresetCount(userId: string, input: StepLogPresetCountInput): Promise<LogPresetConsumptionData | null> {
  return prisma.$transaction(async (tx) => {
    const log = await tx.log.findFirst({
      where: { id: input.logId, userId },
      select: { id: true, isPrimaryJournal: true },
    });
    if (!log) throw new Error("PRESET_NOT_FOUND");
    const date = dateForKey(input.dateKey);
    const [member, entry] = await Promise.all([
      tx.familyMember.findFirst({ where: { id: input.familyMemberId, userId }, select: { id: true } }),
      tx.logEntry.findFirst({ where: { logId: input.logId, familyMemberId: input.familyMemberId, date }, select: { id: true } }),
    ]);
    // The primary journal creates day rows lazily, so only plan-backed logs require an existing day.
    if (!member || (!entry && !log.isPrimaryJournal)) throw new Error("PRESET_NOT_FOUND");

    const preset = await tx.logPreset.findFirst({
      where: { id: input.presetId, userId },
      include: {
        ingredients: {
          orderBy: { position: "asc" },
          include: { ingredient: { include: { unitConversions: true } }, unit: true },
        },
      },
    });
    if (!preset) throw new Error("PRESET_NOT_FOUND");

    const rows = await tx.logPresetConsumption.findMany({
      where: { logId: input.logId, familyMemberId: input.familyMemberId, date, presetId: input.presetId },
    });
    const plan = planPresetStep({
      rows,
      currentRevision: preset.deletedAt === null ? preset.revision : null,
      delta: input.delta,
    });
    if (plan.type === "noop") return null;

    const existing = rows.find((row) => row.presetRevision === plan.presetRevision);
    if (plan.type === "create") {
      await assertSupportedVisibleRows(tx, userId, preset.ingredients);
      const snapshot = createLogPresetSnapshot(preset.name, preset.ingredients.map((row) => {
        const conversion = row.ingredient.unitConversions.find((item) => item.unitId === row.unitId);
        if (!conversion) throw new Error("INVALID_PRESET_CONVERSION");
        return { ingredientId: row.ingredientId, ingredientName: row.ingredient.name, unitId: row.unitId, unitName: row.unit.name, unitNamePlural: row.unit.namePlural, amount: row.amount, gramsPerUnit: conversion.gramsPerUnit, calories: row.ingredient.calories, proteins: row.ingredient.proteins, fats: row.ingredient.fats, carbs: row.ingredient.carbs };
      }));
      const created = await tx.logPresetConsumption.create({
        data: { logId: input.logId, familyMemberId: input.familyMemberId, date, presetId: input.presetId, presetRevision: plan.presetRevision, count: 1, snapshot },
      });
      return consumptionData(created);
    }
    if (!existing) throw new Error("PRESET_NOT_FOUND");
    const guarded = await tx.logPresetConsumption.updateMany({
      where: plan.type === "increment" ? { id: existing.id, count: { lt: EXTRAS_MAX_COUNT } } : { id: existing.id, count: { gt: 0 } },
      data: { count: plan.type === "increment" ? { increment: 1 } : { decrement: 1 }, version: { increment: 1 } },
    });
    const latest = await tx.logPresetConsumption.findUniqueOrThrow({ where: { id: existing.id } });
    return guarded.count === 1 ? consumptionData(latest) : null;
  });
}

async function assertOwnsMember(userId: string, familyMemberId: string) {
  const member = await prisma.familyMember.findFirst({ where: { id: familyMemberId, userId }, select: { id: true } });
  if (!member) throw new Error("PRESET_NOT_FOUND");
}

/** Saved selections for one person plus the presets they can no longer pick (deleted). */
export async function getLogExtrasData(
  userId: string,
  familyMemberId: string,
): Promise<{ selections: ExtrasSelectionRow[]; deleted: DeletedPresetRef[] }> {
  await assertOwnsMember(userId, familyMemberId);
  const [selections, deleted] = await Promise.all([
    prisma.logExtrasSelection.findMany({ where: { familyMemberId }, orderBy: { date: "asc" } }),
    prisma.logPreset.findMany({ where: { userId, deletedAt: { not: null } }, select: { id: true, deletedAt: true } }),
  ]);
  return {
    selections: selections.map((row) => ({ dateKey: row.date.toISOString().slice(0, 10), presetIds: row.presetIds })),
    deleted: deleted.flatMap((row) => (row.deletedAt ? [{ id: row.id, deletedDateKey: row.deletedAt.toISOString().slice(0, 10) }] : [])),
  };
}

/** Writes the person's selection for one date; later days without their own row inherit it. */
export async function saveLogExtrasSelection(userId: string, input: SaveLogExtrasSelectionInput): Promise<ExtrasSelectionRow> {
  await assertOwnsMember(userId, input.familyMemberId);
  const owned = await prisma.logPreset.findMany({ where: { userId, id: { in: input.presetIds } }, select: { id: true } });
  const ownedIds = new Set(owned.map((preset) => preset.id));
  const presetIds = input.presetIds.filter((id) => ownedIds.has(id));
  const date = dateForKey(input.dateKey);
  await prisma.logExtrasSelection.upsert({
    where: { familyMemberId_date: { familyMemberId: input.familyMemberId, date } },
    create: { familyMemberId: input.familyMemberId, date, presetIds },
    update: { presetIds },
  });
  return { dateKey: input.dateKey, presetIds };
}

/**
 * The id counts are recorded under for date-based Logs, created on first use so a fresh week
 * with no meals yet can still log extras.
 */
export async function ensurePrimaryJournalId(userId: string): Promise<string> {
  const existing = await prisma.log.findFirst({ where: { userId, isPrimaryJournal: true }, select: { id: true } });
  if (existing) return existing.id;
  const created = await prisma.log.create({ data: { userId, isPrimaryJournal: true }, select: { id: true } });
  return created.id;
}
