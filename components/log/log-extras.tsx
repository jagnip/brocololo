"use client";

import { Check, Minus, Plus, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Subheader } from "@/components/recipes/recipe-page/subheader";
import type { ExtrasChip, LogPresetDefinition } from "@/lib/log/presets";
import { cn } from "@/lib/utils";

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

const MENU_ROW =
  "flex w-full items-center justify-between gap-3 rounded-sm px-2 py-1.5 pointer-coarse:min-h-11 text-left type-body outline-hidden transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground";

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
        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" size="icon" aria-label="Choose usuals" title="Choose usuals">
              <SlidersHorizontal />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 p-1">
            <div className="flex flex-col gap-0.5">
              {presets.map((preset) => {
                const isShown = selection.has(preset.id);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isShown}
                    className={cn(MENU_ROW, isShown && "bg-accent/60")}
                    onClick={() => toggle(preset.id)}
                  >
                    <span className="min-w-0 truncate" title={preset.name}>
                      {preset.name}
                    </span>
                    {isShown ? <Check className="size-4 shrink-0" aria-hidden /> : <span className="size-4 shrink-0" aria-hidden />}
                  </button>
                );
              })}
            </div>
            <div className="-mx-1 my-1 h-px bg-border" aria-hidden />
            <button type="button" className={MENU_ROW} onClick={onManage}>
              Manage usuals
            </button>
          </PopoverContent>
        </Popover>

        {chips.map((chip) => {
          const summary = summaries[chip.presetId];
          return (
            <div
              key={chip.presetId}
              // Outline Button surface, so chips and the sliders button read as one control family.
              className="flex h-9 pointer-coarse:h-11 min-w-0 max-w-full items-center gap-1 rounded-md border border-border bg-sidebar pl-3 pr-0.5 type-body font-medium text-secondary-foreground shadow-xs"
            >
              <span
                className="mr-1 min-w-0 max-w-48 truncate"
                title={summary ? `${chip.name} — ${summary}` : chip.name}
              >
                {chip.name}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove one ${chip.name}`}
                disabled={chip.count === 0}
                className="pointer-coarse:size-10 hover:bg-muted hover:text-foreground"
                onClick={() => onStep(chip.presetId, -1)}
              >
                <Minus />
              </Button>
              <span
                className="type-body min-w-6 text-center tabular-nums text-foreground"
                aria-live="polite"
                aria-label={`${chip.name} count`}
              >
                {chip.count}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Add one ${chip.name}`}
                disabled={chip.deleted}
                className="pointer-coarse:size-10 hover:bg-muted hover:text-foreground"
                onClick={() => onStep(chip.presetId, 1)}
              >
                <Plus />
              </Button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
