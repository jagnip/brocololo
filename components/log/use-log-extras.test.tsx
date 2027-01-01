import { act, renderHook, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LogPresetConsumptionData, LogPresetDefinition } from "@/lib/log/presets";

vi.mock("@/actions/log-preset-actions", () => ({
  stepLogPresetCountAction: vi.fn(),
  saveLogExtrasSelectionAction: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

import { saveLogExtrasSelectionAction, stepLogPresetCountAction } from "@/actions/log-preset-actions";
import { toast } from "sonner";
import { useLogExtras } from "./use-log-extras";

const PRESETS: LogPresetDefinition[] = [
  { id: "coffee", name: "Coffee", revision: 1, ingredients: [{ ingredientId: "beans", unitId: "g", amount: 10 }] },
  { id: "water", name: "Water", revision: 1, ingredients: [] },
];
const OPTIONS = [
  { id: "beans", name: "Beans", brand: null, defaultUnitId: "g", calories: 200, proteins: 10, fats: 10, carbs: 20, unitConversions: [{ unitId: "g", gramsPerUnit: 1, unitName: "g", unitNamePlural: null }] },
];

function serverRow(count: number): LogPresetConsumptionData {
  return {
    id: "row-1", dateKey: "2026-12-25", presetId: "coffee", presetRevision: 1, count, version: count,
    snapshot: { schemaVersion: 1, name: "Coffee", ingredients: [], macros: { calories: 20, proteins: 1, fats: 1, carbs: 2 } },
  };
}

function setup(initialRows: LogPresetConsumptionData[] = []) {
  return renderHook(() => {
    const [rows, setRows] = useState(initialRows);
    const extras = useLogExtras({
      logId: "log",
      familyMemberId: "member",
      dateKey: "2026-12-25",
      presets: PRESETS,
      ingredientOptions: OPTIONS,
      initialSelections: NO_SELECTIONS,
      initialDeleted: NO_DELETED,
      consumptions: rows,
      updateConsumptions: (_dateKey, updater) => setRows(updater),
    });
    return { rows, extras };
  });
}

const NO_SELECTIONS: never[] = [];
const NO_DELETED: never[] = [];

const countOf = (rows: LogPresetConsumptionData[], presetId = "coffee") =>
  rows.filter((row) => row.presetId === presetId).reduce((sum, row) => sum + row.count, 0);

describe("useLogExtras", () => {
  beforeEach(() => vi.clearAllMocks());

  it("counts a tap immediately, before the server answers", () => {
    vi.mocked(stepLogPresetCountAction).mockReturnValue(new Promise(() => {}));
    const { result } = setup();
    act(() => result.current.extras.step("coffee", 1));
    expect(countOf(result.current.rows)).toBe(1);
    // The optimistic row carries the preset's nutrition so daily totals move at once.
    expect(result.current.rows[0]?.snapshot.macros.calories).toBeCloseTo(20);
  });

  it("applies three rapid taps in order and ends on exactly 3", async () => {
    let served = 0;
    vi.mocked(stepLogPresetCountAction).mockImplementation(async () => {
      served += 1;
      return { type: "success", data: serverRow(served) };
    });
    const { result } = setup();
    act(() => {
      result.current.extras.step("coffee", 1);
      result.current.extras.step("coffee", 1);
      result.current.extras.step("coffee", 1);
    });
    expect(countOf(result.current.rows)).toBe(3);
    await waitFor(() => expect(stepLogPresetCountAction).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(result.current.rows[0]?.version).toBe(3));
    expect(countOf(result.current.rows)).toBe(3);
  });

  it("sends steps one at a time so they cannot arrive out of order", async () => {
    let release: (() => void) | undefined;
    vi.mocked(stepLogPresetCountAction).mockImplementationOnce(
      () => new Promise((resolve) => { release = () => resolve({ type: "success", data: serverRow(1) }); }),
    );
    vi.mocked(stepLogPresetCountAction).mockResolvedValue({ type: "success", data: serverRow(2) });
    const { result } = setup();
    act(() => {
      result.current.extras.step("coffee", 1);
      result.current.extras.step("coffee", 1);
    });
    await Promise.resolve();
    expect(stepLogPresetCountAction).toHaveBeenCalledTimes(1);
    await act(async () => release?.());
    await waitFor(() => expect(stepLogPresetCountAction).toHaveBeenCalledTimes(2));
  });

  it("puts the count back and says so when a save fails", async () => {
    vi.mocked(stepLogPresetCountAction).mockResolvedValue({ type: "error", code: "SAVE_FAILED", message: "Couldn't save usual. Try again." });
    const { result } = setup([serverRow(2)]);
    act(() => result.current.extras.step("coffee", 1));
    expect(countOf(result.current.rows)).toBe(3);
    await waitFor(() => expect(countOf(result.current.rows)).toBe(2));
    expect(toast.error).toHaveBeenCalledWith("Couldn't save usual. Try again.");
  });

  it("starts with every preset selected and saves a changed selection for that date", async () => {
    vi.mocked(saveLogExtrasSelectionAction).mockResolvedValue({ type: "success", data: { dateKey: "2026-12-25", presetIds: ["coffee"] } });
    const { result } = setup();
    expect([...result.current.extras.selection].sort()).toEqual(["coffee", "water"]);
    act(() => result.current.extras.changeSelection(["coffee"]));
    expect([...result.current.extras.selection]).toEqual(["coffee"]);
    expect(saveLogExtrasSelectionAction).toHaveBeenCalledWith({ familyMemberId: "member", dateKey: "2026-12-25", presetIds: ["coffee"] });
  });

  it("restores the previous selection when saving it fails", async () => {
    vi.mocked(saveLogExtrasSelectionAction).mockResolvedValue({ type: "error", code: "SAVE_FAILED", message: "Couldn't save usual. Try again." });
    const { result } = setup();
    act(() => result.current.extras.changeSelection(["coffee"]));
    await waitFor(() => expect([...result.current.extras.selection].sort()).toEqual(["coffee", "water"]));
    expect(toast.error).toHaveBeenCalledWith("Couldn't save usual. Try again.");
  });
});
