"use client";

import type { PlannerPoolGroupedCardData } from "@/lib/log/view-model";
import { cn } from "@/lib/utils";
import { LogPlannerPoolCard } from "./log-planner-pool-card";
import { Subheader } from "../recipes/recipe-page/subheader";

type LogPlannerPoolProps = {
  items: PlannerPoolGroupedCardData[];
  hasPlan: boolean;
};

export function LogPool({ items, hasPlan }: LogPlannerPoolProps) {
  // Tight spacing under subheader; aligns with Log block row gap (gap-y-2).
  return (
    <section className="space-y-2">
      <Subheader>Planned meals</Subheader>
      {items.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-card p-3 type-caption text-muted-foreground">
          {hasPlan ? "No planner meals left in pool." : "There is no plan for this day."}
        </div>
      ) : (
        // Phones: one row of fixed-width cards that scrolls sideways (hold a card to drag it).
        // md–2xl: four columns (¼ width) when pool is full-width; 2xl sidebar stacks one column.
        <ul
          data-testid="log-pool-cards"
          className={cn(
            "gap-item",
            "max-md:-mx-gutter max-md:flex max-md:snap-x max-md:snap-mandatory max-md:scroll-px-gutter max-md:overflow-x-auto max-md:px-gutter max-md:pb-1",
            "md:grid md:grid-cols-4 2xl:grid-cols-1",
          )}
        >
          {items.map((item) => (
            <li
              key={item.id}
              // Long press drags: keep page scroll, and stop iOS selecting text or showing the callout.
              className="touch-manipulation select-none touch-callout-none max-md:w-64 max-md:shrink-0 max-md:snap-start"
            >
              <LogPlannerPoolCard item={item} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
