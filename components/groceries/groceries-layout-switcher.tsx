"use client";

import { Pencil, Plus, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type GroceriesLayoutSwitcherPreset = {
  id: string;
  name: string;
  isBuiltIn: boolean;
};

type GroceriesLayoutSwitcherProps = {
  presets: GroceriesLayoutSwitcherPreset[];
  activePresetId: string | null;
  onPresetChange: (presetId: string) => void;
  onAddLayout?: () => void;
  onEditLayout?: () => void;
  disabled?: boolean;
  /** When false, no preset appears selected if `activePresetId` is null (e.g. new-layout draft). */
  fallbackToFirstPreset?: boolean;
};

/** Show in-page switcher only when the user has at least one custom layout. */
export function shouldShowLayoutSwitcher(
  presets: GroceriesLayoutSwitcherPreset[],
) {
  return presets.some((preset) => !preset.isBuiltIn);
}

function getLayoutPresetLabel(preset: GroceriesLayoutSwitcherPreset) {
  return preset.isBuiltIn ? "Default" : preset.name;
}

/** Dropdown for switching supermarket layout presets. */
export function GroceriesLayoutSwitcher({
  presets,
  activePresetId,
  onPresetChange,
  onAddLayout,
  onEditLayout,
  disabled = false,
  fallbackToFirstPreset = true,
}: GroceriesLayoutSwitcherProps) {
  const safeActiveId = fallbackToFirstPreset
    ? (activePresetId ?? presets[0]?.id ?? null)
    : activePresetId;

  return (
    <div className="flex min-w-0 items-center gap-2">
      <Select
        value={safeActiveId ?? undefined}
        onValueChange={(value) => {
          if (value === "__edit_layout__") onEditLayout?.();
          else if (value === "__new_layout__") onAddLayout?.();
          else onPresetChange(value);
        }}
        disabled={disabled || presets.length === 0}
        allowInlineClear={false}
      >
        <SelectTrigger
          id="grocery-layout-switcher"
          className="w-full min-w-0 md:w-72"
          aria-label="Supermarket layout"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Store aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <SelectValue placeholder="Select layout" />
          </span>
        </SelectTrigger>
        <SelectContent position="popper" align="start">
          {presets.map((preset) => (
            <SelectItem key={preset.id} value={preset.id}>
              {getLayoutPresetLabel(preset)}
            </SelectItem>
          ))}
          {onEditLayout || onAddLayout ? <SelectSeparator /> : null}
          {onEditLayout ? (
            <SelectItem value="__edit_layout__" disabled={presets.find((preset) => preset.id === safeActiveId)?.isBuiltIn !== false}>
              <Pencil aria-hidden />
              Edit aisle order
            </SelectItem>
          ) : null}
          {onAddLayout ? (
            <SelectItem value="__new_layout__">
              <Plus aria-hidden />
              New layout
            </SelectItem>
          ) : null}
        </SelectContent>
      </Select>
      {onAddLayout && !onEditLayout ? (
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="shrink-0"
          aria-label="Add supermarket layout"
          disabled={disabled}
          onClick={onAddLayout}
        >
          <Plus className="h-4 w-4" aria-hidden />
        </Button>
      ) : null}
    </div>
  );
}
