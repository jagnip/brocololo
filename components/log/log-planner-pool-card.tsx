"use client";

import type { ComponentProps } from "react";
import { useDraggable } from "@dnd-kit/core";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { PlannerPoolGroupedCardData } from "@/lib/log/view-model";
import { RecipeImagePlaceholder } from "@/components/recipes/recipe-image-placeholder";

export type LogPlannerPoolCardProps = {
  item: PlannerPoolGroupedCardData;
};

/**
 * Presentational planner pool card. Rendered by the draggable card in the pool and, while a drag is
 * active, by the page's DragOverlay (the phone pool scrolls sideways and would clip a moving card).
 */
export function LogPlannerPoolCardView({
  item,
  className,
  ...props
}: LogPlannerPoolCardProps & ComponentProps<typeof Card>) {
  return (
    <Card
      className={cn("flex flex-row items-stretch gap-0 overflow-hidden p-0", className)}
      {...props}
    >
      {/* ~1/4 width; full card height (flex cross-axis stretch). */}
      <div className="relative w-1/4 shrink-0 basis-1/4 self-stretch overflow-hidden bg-muted">
        {item.imageUrl ? (
          <Image
            src={item.imageUrl}
            alt={item.title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 28vw, 200px"
            quality={85}
          />
        ) : (
          // Reuse the same fallback used by other recipe image surfaces.
          // Custom meals have no source recipe.
          <RecipeImagePlaceholder
            showLabel={false}
            variant={item.sourceRecipeId === null ? "custom-meal" : "recipe"}
          />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 p-3">
        <p className="truncate type-title text-foreground" title={item.title}>
          {item.title}
        </p>
        <Badge variant="outline" className="w-fit type-caption tabular-nums">
          x{item.count}
        </Badge>
      </div>
    </Card>
  );
}

/**
 * Draggable card for a grouped planner pool item on the log day view. It stays in place, dimmed,
 * while the DragOverlay copy follows the pointer.
 */
export function LogPlannerPoolCard({ item }: LogPlannerPoolCardProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `planner-pool-${item.id}`,
    data: { type: "planner-pool-item", item },
  });

  return (
    <LogPlannerPoolCardView
      ref={setNodeRef}
      item={item}
      style={{ opacity: isDragging ? 0.5 : 1 }}
      className="cursor-grab active:cursor-grabbing"
      {...listeners}
      {...attributes}
    />
  );
}
