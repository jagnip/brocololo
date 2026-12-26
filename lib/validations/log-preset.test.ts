import { describe, expect, it } from "vitest";
import {
  createLogPresetSchema,
  saveLogExtrasSelectionSchema,
  stepLogPresetCountSchema,
} from "./log-preset";

describe("log preset validation", () => {
  it("requires a trimmed name and at least one complete positive ingredient row", () => {
    expect(createLogPresetSchema.safeParse({ name: " ", ingredients: [] }).success).toBe(false);
    expect(createLogPresetSchema.safeParse({ name: "Preset", ingredients: [{ ingredientId: "ingredient", unitId: "g", amount: 0 }] }).success).toBe(false);
    expect(createLogPresetSchema.parse({ name: "  Preset  ", ingredients: [{ ingredientId: "ingredient", unitId: "g", amount: 0.5 }] }).name).toBe("Preset");
  });

  it("accepts a +1/-1 step only on a real UTC date", () => {
    const input = { logId: "log", familyMemberId: "member", presetId: "preset" };
    expect(stepLogPresetCountSchema.safeParse({ ...input, dateKey: "2026-02-29", delta: 1 }).success).toBe(false);
    expect(stepLogPresetCountSchema.safeParse({ ...input, dateKey: "2028-02-29", delta: 2 }).success).toBe(false);
    expect(stepLogPresetCountSchema.safeParse({ ...input, dateKey: "2028-02-29", delta: 0 }).success).toBe(false);
    expect(stepLogPresetCountSchema.safeParse({ ...input, dateKey: "2028-02-29", delta: 1 }).success).toBe(true);
    expect(stepLogPresetCountSchema.safeParse({ ...input, dateKey: "2028-02-29", delta: -1 }).success).toBe(true);
  });

  it("de-duplicates a saved extras selection", () => {
    const parsed = saveLogExtrasSelectionSchema.parse({ familyMemberId: "member", dateKey: "2026-12-25", presetIds: ["a", "b", "a"] });
    expect(parsed.presetIds).toEqual(["a", "b"]);
  });
});
