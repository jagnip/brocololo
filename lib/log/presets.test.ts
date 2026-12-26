import { describe, expect, it } from "vitest";
import {
  buildExtrasChips,
  countedConsumptions,
  createLogPresetSnapshot,
  parseLogPresetSnapshot,
  planPresetStep,
  resolveEffectiveSelection,
  summarizeLogPreset,
  type LogPresetConsumptionData,
} from "./presets";

const coffee = {
  ingredientId: "coffee",
  ingredientName: "Coffee",
  unitId: "g",
  unitName: "g",
  unitNamePlural: null,
  amount: 5,
  gramsPerUnit: 1,
  calories: 200,
  proteins: 10,
  fats: 4,
  carbs: 6,
};

describe("createLogPresetSnapshot", () => {
  it("calculates unrounded macros from ingredient-specific conversions", () => {
    const snapshot = createLogPresetSnapshot("Coffee", [
      coffee,
      { ...coffee, ingredientId: "milk", ingredientName: "Milk", unitId: "ml", unitName: "ml", amount: 20, gramsPerUnit: 1.03, calories: 50, proteins: 3, fats: 2, carbs: 5 },
    ]);
    expect(snapshot.macros.calories).toBeCloseTo(20.3);
    expect(snapshot.macros.proteins).toBeCloseTo(1.118);
    expect(snapshot.macros.fats).toBeCloseTo(0.612);
    expect(snapshot.macros.carbs).toBeCloseTo(1.33);
    expect(snapshot.ingredients[1]?.grams).toBe(20.6);
  });

  it("retains duplicate rows and permits zero-calorie ingredients", () => {
    const snapshot = createLogPresetSnapshot("Water", [
      { ...coffee, ingredientId: "water", calories: 0, proteins: 0, fats: 0, carbs: 0 },
      { ...coffee, ingredientId: "water-2", calories: 0, proteins: 0, fats: 0, carbs: 0 },
    ]);
    expect(snapshot.ingredients).toHaveLength(2);
    expect(snapshot.macros).toEqual({ calories: 0, proteins: 0, fats: 0, carbs: 0 });
  });

  it("rejects malformed persisted snapshots and invalid conversions", () => {
    expect(() => parseLogPresetSnapshot({ schemaVersion: 1, name: "Bad", ingredients: [], macros: { calories: Number.NaN, proteins: 0, fats: 0, carbs: 0 } })).toThrow();
    expect(() => createLogPresetSnapshot("Bad", [{ ...coffee, gramsPerUnit: Infinity }])).toThrow("INVALID_PRESET_CONVERSION");
  });
});

describe("resolveEffectiveSelection", () => {
  const active = ["coffee", "water", "tea"];

  it("shows every active preset when the person has never saved a selection", () => {
    expect([...resolveEffectiveSelection({ rows: [], activePresetIds: active, deleted: [], dateKey: "2026-12-25" })].sort()).toEqual(["coffee", "tea", "water"]);
  });

  it("carries the latest earlier selection forward to days without their own", () => {
    const rows = [
      { dateKey: "2026-12-20", presetIds: ["coffee", "water", "tea"] },
      { dateKey: "2026-12-23", presetIds: ["coffee"] },
    ];
    const selection = (dateKey: string) =>
      [...resolveEffectiveSelection({ rows, activePresetIds: active, deleted: [], dateKey })].sort();
    expect(selection("2026-12-22")).toEqual(["coffee", "tea", "water"]);
    expect(selection("2026-12-23")).toEqual(["coffee"]);
    expect(selection("2026-12-30")).toEqual(["coffee"]);
  });

  it("falls back to every active preset for days before the first saved selection", () => {
    const rows = [{ dateKey: "2026-12-23", presetIds: ["coffee"] }];
    expect(resolveEffectiveSelection({ rows, activePresetIds: active, deleted: [], dateKey: "2026-12-01" }).size).toBe(3);
  });

  it("drops a deleted preset from its deletion day onward but keeps it on earlier days", () => {
    const rows = [{ dateKey: "2026-12-01", presetIds: ["coffee", "tea"] }];
    const deleted = [{ id: "tea", deletedDateKey: "2026-12-25" }];
    const resolve = (dateKey: string) =>
      [...resolveEffectiveSelection({ rows, activePresetIds: ["coffee"], deleted, dateKey })].sort();
    expect(resolve("2026-12-24")).toEqual(["coffee", "tea"]);
    expect(resolve("2026-12-25")).toEqual(["coffee"]);
    expect(resolve("2026-12-26")).toEqual(["coffee"]);
  });

  it("ignores selected ids that are neither active nor deleted-later", () => {
    const rows = [{ dateKey: "2026-12-01", presetIds: ["coffee", "ghost"] }];
    expect([...resolveEffectiveSelection({ rows, activePresetIds: ["coffee"], deleted: [], dateKey: "2026-12-02" })]).toEqual(["coffee"]);
  });
});

function consumption(presetId: string, presetRevision: number, count: number, name = presetId): LogPresetConsumptionData {
  return {
    id: `${presetId}-${presetRevision}`,
    dateKey: "2026-12-25",
    presetId,
    presetRevision,
    count,
    version: 1,
    snapshot: { schemaVersion: 1, name, ingredients: [], macros: { calories: 10, proteins: 0, fats: 0, carbs: 0 } },
  };
}

describe("countedConsumptions", () => {
  it("counts only presets in the day's selection, keeping hidden rows untouched elsewhere", () => {
    const rows = [consumption("coffee", 1, 2), consumption("water", 1, 3)];
    expect(countedConsumptions(rows, new Set(["coffee"])).map((row) => row.presetId)).toEqual(["coffee"]);
    // Reselecting restores the very same rows (counts kept).
    expect(countedConsumptions(rows, new Set(["coffee", "water"])).map((row) => row.count)).toEqual([2, 3]);
  });
});

describe("buildExtrasChips", () => {
  const presets = [
    { id: "water", name: "Water", revision: 1, ingredients: [] },
    { id: "coffee", name: "Coffee", revision: 2, ingredients: [] },
    { id: "tea", name: "Evening tea", revision: 1, ingredients: [] },
  ];

  it("shows a chip at zero for every selected preset, alphabetically, and none for unselected ones", () => {
    const chips = buildExtrasChips({ presets, consumptions: [], selection: new Set(["water", "coffee"]) });
    expect(chips.map((chip) => [chip.presetId, chip.count])).toEqual([["coffee", 0], ["water", 0]]);
  });

  it("sums a preset's count across its edited revisions", () => {
    const chips = buildExtrasChips({
      presets,
      consumptions: [consumption("coffee", 1, 2), consumption("coffee", 2, 1)],
      selection: new Set(["coffee"]),
    });
    expect(chips).toEqual([expect.objectContaining({ presetId: "coffee", name: "Coffee", count: 3, deleted: false })]);
  });

  it("keeps a chip for a preset deleted after this day using its recorded name", () => {
    const chips = buildExtrasChips({
      presets,
      consumptions: [consumption("old", 1, 2, "Old drink")],
      selection: new Set(["old"]),
    });
    expect(chips).toEqual([expect.objectContaining({ presetId: "old", name: "Old drink", count: 2, deleted: true })]);
  });
});

describe("planPresetStep", () => {
  it("creates the current revision's row on the first plus", () => {
    expect(planPresetStep({ rows: [], currentRevision: 2, delta: 1 })).toEqual({ type: "create", presetRevision: 2 });
  });

  it("increments the current revision's row, never an older one", () => {
    const rows = [consumption("coffee", 1, 4), consumption("coffee", 2, 1)];
    expect(planPresetStep({ rows, currentRevision: 2, delta: 1 })).toEqual({ type: "increment", presetRevision: 2 });
  });

  it("stops at the maximum count", () => {
    expect(planPresetStep({ rows: [consumption("coffee", 1, 999)], currentRevision: 1, delta: 1 })).toEqual({ type: "noop" });
  });

  it("removes from the current revision first, then from the newest older one", () => {
    const rows = [consumption("coffee", 1, 2), consumption("coffee", 2, 1)];
    expect(planPresetStep({ rows, currentRevision: 2, delta: -1 })).toEqual({ type: "decrement", presetRevision: 2 });
    const afterwards = [consumption("coffee", 1, 2), consumption("coffee", 2, 0)];
    expect(planPresetStep({ rows: afterwards, currentRevision: 2, delta: -1 })).toEqual({ type: "decrement", presetRevision: 1 });
  });

  it("does nothing when minus has nothing to remove", () => {
    expect(planPresetStep({ rows: [consumption("coffee", 1, 0)], currentRevision: 1, delta: -1 })).toEqual({ type: "noop" });
    expect(planPresetStep({ rows: [], currentRevision: 1, delta: -1 })).toEqual({ type: "noop" });
  });

  it("only removes from a deleted preset, never adds", () => {
    expect(planPresetStep({ rows: [consumption("old", 1, 2)], currentRevision: null, delta: 1 })).toEqual({ type: "noop" });
    expect(planPresetStep({ rows: [consumption("old", 1, 2)], currentRevision: null, delta: -1 })).toEqual({ type: "decrement", presetRevision: 1 });
  });
});

describe("summarizeLogPreset", () => {
  const options = [
    { id: "beans", name: "coffee beans", unitConversions: [{ unitId: "g", unitName: "g" }] },
    { id: "milk", name: "oat milk", unitConversions: [{ unitId: "ml", unitName: "ml" }] },
  ];

  it("lists each ingredient with its amount and unit, separated by middots", () => {
    const preset = { id: "p", name: "Coffee", revision: 1, ingredients: [{ ingredientId: "beans", unitId: "g", amount: 18 }, { ingredientId: "milk", unitId: "ml", amount: 150 }] };
    expect(summarizeLogPreset(preset, options)).toBe("18 g coffee beans · 150 ml oat milk");
  });

  it("skips rows whose ingredient or unit is no longer available", () => {
    const preset = { id: "p", name: "Coffee", revision: 1, ingredients: [{ ingredientId: "beans", unitId: "g", amount: 18 }, { ingredientId: "gone", unitId: "g", amount: 1 }, { ingredientId: "milk", unitId: "cup", amount: 1 }] };
    expect(summarizeLogPreset(preset, options)).toBe("18 g coffee beans");
  });
});
