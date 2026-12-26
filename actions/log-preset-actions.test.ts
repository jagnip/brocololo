import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/log-presets", () => ({
  createLogPreset: vi.fn(),
  updateLogPreset: vi.fn(),
  deleteLogPreset: vi.fn(),
  stepLogPresetCount: vi.fn(),
  saveLogExtrasSelection: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({ requireUser: vi.fn().mockResolvedValue({ id: "user" }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createLogPreset, saveLogExtrasSelection, stepLogPresetCount } from "@/lib/db/log-presets";
import { createLogPresetAction, saveLogExtrasSelectionAction, stepLogPresetCountAction } from "./log-preset-actions";

describe("log preset actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("does not call the database for an invalid definition", async () => {
    const result = await createLogPresetAction({ name: "", ingredients: [] });
    expect(result).toMatchObject({ type: "error", code: "VALIDATION" });
    expect(createLogPreset).not.toHaveBeenCalled();
  });

  it("uses the authenticated user and returns canonical definitions", async () => {
    const preset = { id: "preset", name: "Coffee", revision: 1, ingredients: [] };
    vi.mocked(createLogPreset).mockResolvedValue(preset);
    await expect(createLogPresetAction({ name: "Coffee", ingredients: [{ ingredientId: "ingredient", unitId: "g", amount: 1 }] })).resolves.toEqual({ type: "success", data: preset });
    expect(createLogPreset).toHaveBeenCalledWith("user", { name: "Coffee", ingredients: [{ ingredientId: "ingredient", unitId: "g", amount: 1 }] });
  });

  const step = { logId: "log", familyMemberId: "member", dateKey: "2026-12-25", presetId: "preset", delta: 1 as const };

  it("steps a count for the authenticated user and returns the changed row", async () => {
    const row = { id: "c1", dateKey: "2026-12-25", presetId: "preset", presetRevision: 1, count: 3, version: 1, snapshot: {} };
    vi.mocked(stepLogPresetCount).mockResolvedValue(row as never);
    await expect(stepLogPresetCountAction(step)).resolves.toEqual({ type: "success", data: row });
    expect(stepLogPresetCount).toHaveBeenCalledWith("user", step);
  });

  it("rejects a step other than +1 or -1 before touching the database", async () => {
    const result = await stepLogPresetCountAction({ ...step, delta: 5 as never });
    expect(result).toMatchObject({ type: "error", code: "VALIDATION" });
    expect(stepLogPresetCount).not.toHaveBeenCalled();
  });

  it("reports a missing preset or log without leaking database details", async () => {
    vi.mocked(stepLogPresetCount).mockRejectedValue(new Error("PRESET_NOT_FOUND"));
    await expect(stepLogPresetCountAction(step)).resolves.toEqual({ type: "error", code: "NOT_FOUND", message: "This usual no longer exists." });
  });

  it("saves a person's selection for a date for the authenticated user", async () => {
    vi.mocked(saveLogExtrasSelection).mockResolvedValue({ dateKey: "2026-12-25", presetIds: ["a"] });
    const input = { familyMemberId: "member", dateKey: "2026-12-25", presetIds: ["a"] };
    await expect(saveLogExtrasSelectionAction(input)).resolves.toEqual({ type: "success", data: { dateKey: "2026-12-25", presetIds: ["a"] } });
    expect(saveLogExtrasSelection).toHaveBeenCalledWith("user", input);
  });
});
