"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { ROUTES } from "@/lib/constants";
import {
  createLogPreset,
  deleteLogPreset,
  saveLogExtrasSelection,
  stepLogPresetCount,
  updateLogPreset,
} from "@/lib/db/log-presets";
import {
  createLogPresetSchema,
  deleteLogPresetSchema,
  saveLogExtrasSelectionSchema,
  stepLogPresetCountSchema,
  updateLogPresetSchema,
  type CreateLogPresetInput,
  type DeleteLogPresetInput,
  type SaveLogExtrasSelectionInput,
  type StepLogPresetCountInput,
  type UpdateLogPresetInput,
} from "@/lib/validations/log-preset";

export type PresetActionResult<T> =
  | { type: "success"; data: T }
  | { type: "error"; code: "VALIDATION" | "NOT_FOUND" | "CONFLICT" | "SAVE_FAILED"; message: string };

function revalidatePresetLog(logId?: string) {
  if (logId) revalidatePath(ROUTES.logView(logId));
  revalidatePath("/log/plan/[planId]", "page");
}

function actionError(error: unknown): PresetActionResult<never> {
  if (error instanceof Error && error.message === "PRESET_NOT_FOUND") return { type: "error", code: "NOT_FOUND", message: "This usual no longer exists." };
  if (error instanceof Error && error.message === "PRESET_CONFLICT") return { type: "error", code: "CONFLICT", message: "This usual changed elsewhere. Reload and try again." };
  console.error("Error saving log preset", error);
  return { type: "error", code: "SAVE_FAILED", message: "Couldn't save usual. Try again." };
}

export async function createLogPresetAction(input: CreateLogPresetInput): Promise<PresetActionResult<Awaited<ReturnType<typeof createLogPreset>>>> {
  const parsed = createLogPresetSchema.safeParse(input);
  if (!parsed.success) return { type: "error", code: "VALIDATION", message: parsed.error.issues[0]?.message ?? "Couldn't save. Reload and try again." };
  try {
    const preset = await createLogPreset((await requireUser()).id, parsed.data);
    revalidatePresetLog();
    return { type: "success", data: preset };
  } catch (error) { return actionError(error); }
}

export async function updateLogPresetAction(input: UpdateLogPresetInput): Promise<PresetActionResult<Awaited<ReturnType<typeof updateLogPreset>>>> {
  const parsed = updateLogPresetSchema.safeParse(input);
  if (!parsed.success) return { type: "error", code: "VALIDATION", message: parsed.error.issues[0]?.message ?? "Couldn't save. Reload and try again." };
  try {
    const preset = await updateLogPreset((await requireUser()).id, parsed.data);
    revalidatePresetLog();
    return { type: "success", data: preset };
  } catch (error) { return actionError(error); }
}

export async function deleteLogPresetAction(input: DeleteLogPresetInput): Promise<PresetActionResult<string>> {
  const parsed = deleteLogPresetSchema.safeParse(input);
  if (!parsed.success) return { type: "error", code: "VALIDATION", message: parsed.error.issues[0]?.message ?? "Couldn't save. Reload and try again." };
  try {
    const presetId = await deleteLogPreset((await requireUser()).id, parsed.data);
    revalidatePresetLog();
    return { type: "success", data: presetId };
  } catch (error) { return actionError(error); }
}

export async function stepLogPresetCountAction(input: StepLogPresetCountInput): Promise<PresetActionResult<Awaited<ReturnType<typeof stepLogPresetCount>>>> {
  const parsed = stepLogPresetCountSchema.safeParse(input);
  if (!parsed.success) return { type: "error", code: "VALIDATION", message: "Couldn't save. Reload and try again." };
  try {
    const consumption = await stepLogPresetCount((await requireUser()).id, parsed.data);
    revalidatePresetLog(parsed.data.logId);
    return { type: "success", data: consumption };
  } catch (error) { return actionError(error); }
}

export async function saveLogExtrasSelectionAction(input: SaveLogExtrasSelectionInput): Promise<PresetActionResult<Awaited<ReturnType<typeof saveLogExtrasSelection>>>> {
  const parsed = saveLogExtrasSelectionSchema.safeParse(input);
  if (!parsed.success) return { type: "error", code: "VALIDATION", message: "Couldn't save. Reload and try again." };
  try {
    const selection = await saveLogExtrasSelection((await requireUser()).id, parsed.data);
    return { type: "success", data: selection };
  } catch (error) { return actionError(error); }
}
