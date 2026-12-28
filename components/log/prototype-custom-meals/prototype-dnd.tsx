"use client";

// PROTOTYPE: drag planned meals from the pool onto prototype slots, in memory only.
// Uses its own droppable type so the real Log drop handler (which saves) ignores these drops.

import type { ReactNode } from "react";
import { useDndMonitor, useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import type { PlannerPoolCardData } from "@/lib/log/view-model";
import type { PrototypeLogState, ProtoSlot } from "./use-prototype-log-state";

const PROTO_SLOT_TYPE = "proto-log-slot";

export function ProtoSlotDropZone({
  mealType,
  children,
  className,
}: {
  mealType: ProtoSlot["mealType"];
  /** A function child receives `isOver` and draws the highlight itself (on its own card). */
  children: ReactNode | ((isOver: boolean) => ReactNode);
  className?: string;
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: `proto-log-slot-${mealType}`,
    data: { type: PROTO_SLOT_TYPE, mealType },
  });
  return (
    <div
      ref={setNodeRef}
      data-drop-over={isOver ? "true" : undefined}
      className={cn(
        "rounded-lg transition-colors",
        // Same highlight as the real LogSlotDropZone.
        typeof children !== "function" && isOver && "bg-accent/85 ring-1 ring-accent dark:bg-accent/75",
        className,
      )}
    >
      {typeof children === "function" ? children(isOver) : children}
    </div>
  );
}

/** Planned meals dropped on a slot become new meals; logged meals dragged onto a slot move there. */
export function usePlannerPoolDrop(state: PrototypeLogState) {
  useDndMonitor({
    onDragEnd(event) {
      const active = event.active.data.current;
      const over = event.over?.data.current;
      if (over?.type !== PROTO_SLOT_TYPE) return;
      const targetMealType = over.mealType as ProtoSlot["mealType"];
      if (active?.type === "planner-pool-item") {
        state.actions.addPlannedMeal(targetMealType, active.item as PlannerPoolCardData);
      }
      // Prototype cards reuse LogRecipeCard, whose drag `entryId` carries the prototype meal id.
      // The real handler ignores these drops: its target type is "log-slot", and the id matches no entry.
      if (active?.type === "log-slot-item" && typeof active.entryId === "string") {
        state.actions.moveMeal(active.entryId, targetMealType);
      }
    },
  });
}
