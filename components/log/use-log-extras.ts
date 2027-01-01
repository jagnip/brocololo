"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { saveLogExtrasSelectionAction, stepLogPresetCountAction } from "@/actions/log-preset-actions";
import type { LogIngredientOption } from "@/components/log/log-ingredient-rows";
import {
  buildExtrasChips,
  createLogPresetSnapshot,
  planPresetStep,
  resolveEffectiveSelection,
  type DeletedPresetRef,
  type ExtrasChip,
  type ExtrasSelectionRow,
  type LogPresetConsumptionData,
  type LogPresetDefinition,
  type LogPresetSnapshot,
} from "@/lib/log/presets";

const MISSING_CONTEXT_MESSAGE = "Couldn't save usuals. Reload and try again.";

type UseLogExtrasInput = {
  logId?: string;
  familyMemberId?: string;
  /** The viewed day; steps and selection changes apply to it. */
  dateKey: string | null;
  presets: LogPresetDefinition[];
  ingredientOptions: LogIngredientOption[];
  initialSelections: ExtrasSelectionRow[];
  initialDeleted: DeletedPresetRef[];
  /** The viewed day's recorded rows (including hidden presets). */
  consumptions: LogPresetConsumptionData[];
  updateConsumptions: (
    dateKey: string,
    updater: (rows: LogPresetConsumptionData[]) => LogPresetConsumptionData[],
  ) => void;
};

/** The nutrition a count of this preset adds, so daily totals move before the server answers. */
function optimisticSnapshot(preset: LogPresetDefinition, options: LogIngredientOption[]): LogPresetSnapshot {
  const byId = new Map(options.map((option) => [option.id, option]));
  try {
    return createLogPresetSnapshot(
      preset.name,
      preset.ingredients.map((row) => {
        const ingredient = byId.get(row.ingredientId);
        const conversion = ingredient?.unitConversions.find((item) => item.unitId === row.unitId);
        if (!ingredient || !conversion) throw new Error("MISSING_INGREDIENT");
        return {
          ingredientId: ingredient.id,
          ingredientName: ingredient.name,
          unitId: row.unitId,
          unitName: conversion.unitName,
          unitNamePlural: conversion.unitNamePlural,
          amount: row.amount,
          gramsPerUnit: conversion.gramsPerUnit,
          calories: ingredient.calories,
          proteins: ingredient.proteins,
          fats: ingredient.fats,
          carbs: ingredient.carbs,
        };
      }),
    );
  } catch {
    // The server's row replaces this one as soon as the save returns.
    return { schemaVersion: 1, name: preset.name, ingredients: [], macros: { calories: 0, proteins: 0, fats: 0, carbs: 0 } };
  }
}

function adjustCount(rows: LogPresetConsumptionData[], presetId: string, presetRevision: number, by: number) {
  return rows.map((row) =>
    row.presetId === presetId && row.presetRevision === presetRevision
      ? { ...row, count: Math.max(0, row.count + by) }
      : row,
  );
}

/**
 * Extras state for the viewed day: the person's chip selection and optimistic +1/−1 steps.
 * Taps update the count and totals at once; saves run one at a time per preset so they land in
 * order, and a failed save puts the count back and says so.
 */
export function useLogExtras({
  logId,
  familyMemberId,
  dateKey,
  presets,
  ingredientOptions,
  initialSelections,
  initialDeleted,
  consumptions,
  updateConsumptions,
}: UseLogExtrasInput) {
  const [selectionRows, setSelectionRows] = useState(initialSelections);
  const [deleted, setDeleted] = useState(initialDeleted);
  useEffect(() => setSelectionRows(initialSelections), [initialSelections]);
  useEffect(() => setDeleted(initialDeleted), [initialDeleted]);

  const activePresetIds = useMemo(() => presets.map((preset) => preset.id), [presets]);
  const resolveSelection = useCallback(
    (day: string) => resolveEffectiveSelection({ rows: selectionRows, activePresetIds, deleted, dateKey: day }),
    [selectionRows, activePresetIds, deleted],
  );
  const selection = useMemo(() => (dateKey ? resolveSelection(dateKey) : new Set<string>()), [dateKey, resolveSelection]);

  // Latest known rows, advanced synchronously so several taps in one frame build on each other.
  const rowsRef = useRef(consumptions);
  useEffect(() => {
    rowsRef.current = consumptions;
  }, [consumptions]);
  const pending = useRef(new Map<string, number>());
  const queues = useRef(new Map<string, Promise<void>>());
  const nonce = useRef(0);

  const step = useCallback(
    (presetId: string, delta: 1 | -1) => {
      if (!logId || !familyMemberId || !dateKey) {
        toast.error(MISSING_CONTEXT_MESSAGE);
        return;
      }
      const preset = presets.find((item) => item.id === presetId);
      const rows = rowsRef.current.filter((row) => row.presetId === presetId);
      const plan = planPresetStep({ rows, currentRevision: preset?.revision ?? null, delta });
      if (plan.type === "noop") return;

      const day = dateKey;
      const revision = plan.presetRevision;
      const apply = (all: LogPresetConsumptionData[]) => {
        if (plan.type !== "create") return adjustCount(all, presetId, revision, delta);
        nonce.current += 1;
        return [
          ...all,
          {
            id: `optimistic-${nonce.current}`,
            dateKey: day,
            presetId,
            presetRevision: revision,
            count: 1,
            version: 0,
            snapshot: preset ? optimisticSnapshot(preset, ingredientOptions) : { schemaVersion: 1 as const, name: "", ingredients: [], macros: { calories: 0, proteins: 0, fats: 0, carbs: 0 } },
          },
        ];
      };
      rowsRef.current = apply(rowsRef.current);
      const optimisticRows = rowsRef.current;
      updateConsumptions(day, () => optimisticRows);

      const key = `${day}:${presetId}`;
      pending.current.set(key, (pending.current.get(key) ?? 0) + 1);
      const previous = queues.current.get(key) ?? Promise.resolve();
      queues.current.set(
        key,
        previous.then(async () => {
          const result = await stepLogPresetCountAction({ logId, familyMemberId, dateKey: day, presetId, delta });
          const remaining = (pending.current.get(key) ?? 1) - 1;
          pending.current.set(key, remaining);
          if (result.type === "error" || result.data == null) {
            if (result.type === "error") toast.error(result.message);
            rowsRef.current = adjustCount(rowsRef.current, presetId, revision, -delta);
            const reverted = rowsRef.current;
            updateConsumptions(day, () => reverted);
            return;
          }
          const saved = result.data;
          const matches = (row: LogPresetConsumptionData) => row.presetId === saved.presetId && row.presetRevision === saved.presetRevision;
          // While more taps are waiting, keep the optimistic count and only adopt the saved ids.
          const settled = rowsRef.current.some(matches)
            ? rowsRef.current.map((row) =>
                matches(row) ? (remaining === 0 ? saved : { ...row, id: saved.id, version: saved.version }) : row,
              )
            : [...rowsRef.current, saved];
          rowsRef.current = settled;
          updateConsumptions(day, () => settled);
        }),
      );
    },
    [dateKey, familyMemberId, ingredientOptions, logId, presets, updateConsumptions],
  );

  const changeSelection = useCallback(
    (presetIds: string[]) => {
      if (!familyMemberId || !dateKey) {
        toast.error(MISSING_CONTEXT_MESSAGE);
        return;
      }
      const day = dateKey;
      const previousRows = selectionRows;
      setSelectionRows([...previousRows.filter((row) => row.dateKey !== day), { dateKey: day, presetIds }]);
      void saveLogExtrasSelectionAction({ familyMemberId, dateKey: day, presetIds }).then((result) => {
        if (result.type === "error") {
          setSelectionRows(previousRows);
          toast.error(result.message);
        }
      });
    },
    [dateKey, familyMemberId, selectionRows],
  );

  /** A new preset shows up for the viewed day at once. */
  const addToSelection = useCallback(
    (presetId: string) => changeSelection([...selection, presetId]),
    [changeSelection, selection],
  );

  /** A deleted preset drops off today and later; earlier days keep their own chips. */
  const markDeleted = useCallback((presetId: string) => {
    setDeleted((current) => [...current, { id: presetId, deletedDateKey: new Date().toISOString().slice(0, 10) }]);
  }, []);

  const chips: ExtrasChip[] = useMemo(
    () =>
      buildExtrasChips({
        presets,
        consumptions: consumptions.filter((row) => selection.has(row.presetId)),
        selection,
      }),
    [consumptions, presets, selection],
  );

  return { selection, resolveSelection, chips, step, changeSelection, addToSelection, markDeleted };
}
