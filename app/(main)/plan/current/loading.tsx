import { PlanEditorSkeleton } from "@/components/planner/plan-editor-skeleton";

/** Plan tab root: resolves the current plan, so show the plan skeleton while it loads. */
export default function Loading() {
  return (
    <div className="page-container">
      <PlanEditorSkeleton />
    </div>
  );
}
