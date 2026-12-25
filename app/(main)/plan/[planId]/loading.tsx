import { PlanEditorSkeleton } from "@/components/planner/plan-editor-skeleton";

/** Meal plan page: cooking checklist and daily planner (no tabs row; Log is its own page). */
export default function Loading() {
  return (
    <div className="page-container">
      <PlanEditorSkeleton />
    </div>
  );
}
