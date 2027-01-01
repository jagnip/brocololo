"use client";

import { Coffee, Minus, Pencil, Plus, SlidersHorizontal } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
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


/**
 * Menu items keep focus after a tap, and the primitive tints focused rows like hover, so the row just
 * toggled would stay highlighted on a phone. Drop that focus on touch; mouse and keyboard keep theirs.
 */
function keepOpenAfterSelect(event: Event) {
  event.preventDefault();
  if (window.matchMedia("(pointer: coarse)").matches && event.currentTarget instanceof HTMLElement) {
    event.currentTarget.blur();
  }
}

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
  // Match the in-memory Manage usuals reorder prototype without changing saved selections.
  const prototypeOrder = new Map(presets.map((preset, index) => [preset.id, index]));
  const displayChips = process.env.NODE_ENV !== "production"
    ? chips.toSorted((a, b) =>
        (prototypeOrder.get(a.presetId) ?? presets.length) -
        (prototypeOrder.get(b.presetId) ?? presets.length))
    : chips;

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
        <EmptyState
          size="section"
          icon={Coffee}
          title="No usuals yet"
          description="Add drinks, snacks or supplements you have most days."
          action={
            <Button type="button" variant="outline" size="sm" onClick={onManage}>
              Manage usuals
            </Button>
          }
        />
      </section>
    );
  }

  return (
    <section aria-labelledby="log-extras-heading" className="flex flex-col gap-2">
      {/* Choosing which usuals show sits beside the title, so it stays put while the chips scroll. */}
      <div className="flex items-center gap-item">
        <Subheader>
          <span id="log-extras-heading">Usuals</span>
        </Subheader>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="shrink-0"
              aria-label="Choose usuals"
              title="Choose usuals"
            >
              <SlidersHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            {presets.map((preset) => (
              <DropdownMenuCheckboxItem
                key={preset.id}
                checked={selection.has(preset.id)}
                // Keep the menu open so several usuals can be toggled in one go.
                onSelect={keepOpenAfterSelect}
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
      </div>
      {/*
        Phones: one row that scrolls sideways. The py-4/-my-2 pair gives a 16px swipe zone above and
        below the chips (76px total on touch) while moving the page by only 8px each side.
        md+: chips wrap as before.
      */}
      <div
        data-testid="log-extras-chips"
        className={cn(
          "flex items-center gap-2",
          "max-md:-mx-gutter max-md:-my-2 max-md:overflow-x-auto max-md:px-gutter max-md:py-4",
          "md:flex-wrap",
        )}
      >
        {displayChips.map((chip) => {
          const summary = summaries[chip.presetId];
          return (
            <ButtonGroup key={chip.presetId} aria-label={chip.name} className="min-w-0 max-w-full max-md:shrink-0">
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
