"use client";

import { Minus, Pencil, Plus, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupText } from "@/components/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Subheader } from "@/components/recipes/recipe-page/subheader";
import type { ExtrasChip, LogPresetDefinition } from "@/lib/log/presets";

type LogExtrasProps = {
  /** Active presets, for the selection menu. */
  presets: LogPresetDefinition[];
  chips: ExtrasChip[];
  /** Presets shown on the viewed day. */
  selection: Set<string>;
  /** Hover text per preset: its ingredient summary. */
  summaries: Record<string, string>;
  onStep: (presetId: string, delta: 1 | -1) => void;
  onSelectionChange: (presetIds: string[]) => void;
  onManage: () => void;
};


/**
 * Extras: one chip per selected preset (name, minus, count, plus) for logging repeats outside
 * meals. The sliders menu changes only which presets show; it never edits a count.
 */
export function LogExtras({
  presets,
  chips,
  selection,
  summaries,
  onStep,
  onSelectionChange,
  onManage,
}: LogExtrasProps) {
  function toggle(presetId: string) {
    const next = new Set(selection);
    if (next.has(presetId)) next.delete(presetId);
    else next.add(presetId);
    const activeIds = new Set(presets.map((preset) => preset.id));
    // Keep the menu's order; retain ids for presets deleted after this day so past chips survive.
    const retained = [...selection].filter((id) => !activeIds.has(id));
    onSelectionChange([...presets.filter((preset) => next.has(preset.id)).map((preset) => preset.id), ...retained]);
  }

  if (presets.length === 0 && chips.length === 0) {
    return (
      <section aria-labelledby="log-extras-heading" className="flex flex-col gap-2">
        <Subheader>
          <span id="log-extras-heading">Usuals</span>
        </Subheader>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card p-4">
          <p className="type-body text-muted-foreground">
            You haven&apos;t added a usual yet. Add drinks, snacks or supplements you have most days.
          </p>
          <Button type="button" variant="outline" onClick={onManage}>
            Manage usuals
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="log-extras-heading" className="flex flex-col gap-2">
      <Subheader>
        <span id="log-extras-heading">Usuals</span>
      </Subheader>
      <div className="flex flex-wrap items-center gap-2">
        {/* First in the row so choosing which extras show never moves it. */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" size="icon" aria-label="Choose usuals" title="Choose usuals">
              <SlidersHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            {presets.map((preset) => (
              <DropdownMenuCheckboxItem
                key={preset.id}
                checked={selection.has(preset.id)}
                // Keep the menu open so several usuals can be toggled in one go.
                onSelect={(event) => event.preventDefault()}
                onCheckedChange={() => toggle(preset.id)}
              >
                <span className="min-w-0 truncate" title={preset.name}>
                  {preset.name}
                </span>
              </DropdownMenuCheckboxItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onManage}>
              <Pencil aria-hidden />
              Manage usuals
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {chips.map((chip) => {
          const summary = summaries[chip.presetId];
          return (
            <ButtonGroup key={chip.presetId} aria-label={chip.name} className="min-w-0 max-w-full">
              <ButtonGroupText title={summary ? `${chip.name} — ${summary}` : chip.name}>
                <span className="min-w-0 max-w-48 truncate">{chip.name}</span>
              </ButtonGroupText>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={`Remove one ${chip.name}`}
                disabled={chip.count === 0}
                onClick={() => onStep(chip.presetId, -1)}
              >
                <Minus />
              </Button>
              <ButtonGroupText className="min-w-9 justify-center">
                <span className="tabular-nums text-foreground" aria-live="polite" aria-label={`${chip.name} count`}>
                  {chip.count}
                </span>
              </ButtonGroupText>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={`Add one ${chip.name}`}
                disabled={chip.deleted}
                onClick={() => onStep(chip.presetId, 1)}
              >
                <Plus />
              </Button>
            </ButtonGroup>
          );
        })}
      </div>
    </section>
  );
}
