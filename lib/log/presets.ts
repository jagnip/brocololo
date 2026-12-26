import { z } from "zod";
import type { LogMacroTotals } from "./statistics";

export type LogPresetDefinition = {
  id: string;
  name: string;
  revision: number;
  ingredients: Array<{ ingredientId: string; unitId: string; amount: number }>;
};

export type LogPresetSnapshot = {
  schemaVersion: 1;
  name: string;
  ingredients: Array<{
    ingredientId: string;
    ingredientName: string;
    unitId: string;
    unitName: string;
    unitNamePlural: string | null;
    amount: number;
    gramsPerUnit: number;
    grams: number;
  }>;
  macros: LogMacroTotals;
};

export type LogPresetConsumptionData = {
  id: string;
  dateKey: string;
  presetId: string;
  presetRevision: number;
  count: number;
  version: number;
  snapshot: LogPresetSnapshot;
};

const finiteNonNegative = z.number().finite().nonnegative();
export const logPresetSnapshotSchema = z.object({
  schemaVersion: z.literal(1),
  name: z.string(),
  ingredients: z.array(z.object({
    ingredientId: z.string().min(1),
    ingredientName: z.string().min(1),
    unitId: z.string().min(1),
    unitName: z.string().min(1),
    unitNamePlural: z.string().nullable(),
    amount: z.number().finite().positive(),
    gramsPerUnit: z.number().finite().positive(),
    grams: z.number().finite().positive(),
  })),
  macros: z.object({ calories: finiteNonNegative, proteins: finiteNonNegative, fats: finiteNonNegative, carbs: finiteNonNegative }),
});

export type ResolvedLogPresetIngredient = {
  ingredientId: string;
  ingredientName: string;
  unitId: string;
  unitName: string;
  unitNamePlural: string | null;
  amount: number;
  gramsPerUnit: number;
  calories: number;
  proteins: number;
  fats: number;
  carbs: number;
};

export function createLogPresetSnapshot(name: string, ingredients: ResolvedLogPresetIngredient[]): LogPresetSnapshot {
  if (ingredients.length === 0) throw new Error("PRESET_INGREDIENTS_REQUIRED");
  const macros: LogMacroTotals = { calories: 0, proteins: 0, fats: 0, carbs: 0 };
  const snapshotIngredients = ingredients.map((row) => {
    if (![row.amount, row.gramsPerUnit, row.calories, row.proteins, row.fats, row.carbs].every(Number.isFinite) || row.amount <= 0 || row.gramsPerUnit <= 0) {
      throw new Error("INVALID_PRESET_CONVERSION");
    }
    const grams = row.amount * row.gramsPerUnit;
    macros.calories += (grams * row.calories) / 100;
    macros.proteins += (grams * row.proteins) / 100;
    macros.fats += (grams * row.fats) / 100;
    macros.carbs += (grams * row.carbs) / 100;
    return { ingredientId: row.ingredientId, ingredientName: row.ingredientName, unitId: row.unitId, unitName: row.unitName, unitNamePlural: row.unitNamePlural, amount: row.amount, gramsPerUnit: row.gramsPerUnit, grams };
  });
  return logPresetSnapshotSchema.parse({ schemaVersion: 1, name, ingredients: snapshotIngredients, macros });
}

export function parseLogPresetSnapshot(snapshot: unknown): LogPresetSnapshot {
  return logPresetSnapshotSchema.parse(snapshot);
}

/* ---- Extras chips: per-person, per-day selection of which presets show ---- */

export type ExtrasSelectionRow = { dateKey: string; presetIds: string[] };
export type DeletedPresetRef = { id: string; deletedDateKey: string };

/**
 * The presets shown for one person on one day: the latest saved selection on or before
 * `dateKey` (so each new day inherits the previous one), or every active preset when
 * none exists. A deleted preset drops out from its deletion day onward but stays on
 * earlier days, so past logs keep their own chips.
 */
export function resolveEffectiveSelection(input: {
  rows: ExtrasSelectionRow[];
  activePresetIds: string[];
  deleted: DeletedPresetRef[];
  dateKey: string;
}): Set<string> {
  const latest = input.rows
    .filter((row) => row.dateKey <= input.dateKey)
    .reduce<ExtrasSelectionRow | null>((best, row) => (best == null || row.dateKey > best.dateKey ? row : best), null);
  const active = new Set(input.activePresetIds);
  if (!latest) return active;
  const deletedLater = new Set(input.deleted.filter((ref) => ref.deletedDateKey > input.dateKey).map((ref) => ref.id));
  return new Set(latest.presetIds.filter((id) => active.has(id) || deletedLater.has(id)));
}

/** Only presets in the day's effective selection count toward that day; hidden rows are kept, not deleted. */
export function countedConsumptions(
  consumptions: LogPresetConsumptionData[],
  selection: Set<string>,
): LogPresetConsumptionData[] {
  return consumptions.filter((row) => selection.has(row.presetId));
}

export type ExtrasChip = {
  presetId: string;
  name: string;
  /** Sum across every edited revision recorded that day. */
  count: number;
  /** True when the preset was deleted later than this day; shown from its recorded name. */
  deleted: boolean;
};

export function buildExtrasChips(input: {
  presets: LogPresetDefinition[];
  consumptions: LogPresetConsumptionData[];
  selection: Set<string>;
}): ExtrasChip[] {
  const countByPreset = new Map<string, number>();
  const recordedName = new Map<string, string>();
  for (const row of input.consumptions) {
    countByPreset.set(row.presetId, (countByPreset.get(row.presetId) ?? 0) + row.count);
    recordedName.set(row.presetId, row.snapshot.name);
  }
  const active = new Set(input.presets.map((preset) => preset.id));
  const chips: ExtrasChip[] = input.presets
    .filter((preset) => input.selection.has(preset.id))
    .map((preset) => ({ presetId: preset.id, name: preset.name, count: countByPreset.get(preset.id) ?? 0, deleted: false }));
  for (const presetId of input.selection) {
    if (active.has(presetId) || !recordedName.has(presetId)) continue;
    chips.push({ presetId, name: recordedName.get(presetId) ?? "", count: countByPreset.get(presetId) ?? 0, deleted: true });
  }
  return chips.sort((a, b) => a.name.localeCompare(b.name));
}

export const EXTRAS_MAX_COUNT = 999;

export type PresetStepPlan =
  | { type: "create" | "increment" | "decrement"; presetRevision: number }
  | { type: "noop" };

/**
 * Decides which recorded row a +1/−1 tap changes. Plus always targets the preset's current
 * revision (never an older one, never a deleted preset); minus removes from the current
 * revision first, then from the newest older revision that still has a count.
 */
export function planPresetStep(input: {
  rows: Array<{ presetRevision: number; count: number }>;
  /** The preset's current revision, or null when it has been deleted. */
  currentRevision: number | null;
  delta: 1 | -1;
}): PresetStepPlan {
  if (input.delta === 1) {
    if (input.currentRevision == null) return { type: "noop" };
    const current = input.rows.find((row) => row.presetRevision === input.currentRevision);
    if (!current) return { type: "create", presetRevision: input.currentRevision };
    if (current.count >= EXTRAS_MAX_COUNT) return { type: "noop" };
    return { type: "increment", presetRevision: input.currentRevision };
  }
  const removable = input.rows
    .filter((row) => row.count > 0)
    .sort((a, b) => {
      if (a.presetRevision === input.currentRevision) return -1;
      if (b.presetRevision === input.currentRevision) return 1;
      return b.presetRevision - a.presetRevision;
    })[0];
  return removable ? { type: "decrement", presetRevision: removable.presetRevision } : { type: "noop" };
}

/** "18 g coffee beans · 150 ml oat milk" — rows whose ingredient or unit is gone are skipped. */
export function summarizeLogPreset(
  preset: LogPresetDefinition,
  options: Array<{ id: string; name: string; unitConversions: Array<{ unitId: string; unitName: string }> }>,
): string {
  const byId = new Map(options.map((option) => [option.id, option]));
  return preset.ingredients
    .flatMap((row) => {
      const ingredient = byId.get(row.ingredientId);
      const unit = ingredient?.unitConversions.find((item) => item.unitId === row.unitId);
      return ingredient && unit ? [`${row.amount} ${unit.unitName} ${ingredient.name}`] : [];
    })
    .join(" · ");
}
