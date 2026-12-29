import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors the Meal plan page: cooking checklist above the daily planner. */
export function PlanEditorSkeleton() {
  return (
    <section aria-busy="true" aria-label="Loading planner">
      {/* Same grid and spacing as `PlanMealChecklist`: Breakfast / Lunch / Dinner columns. */}
      <div className="mb-6 grid grid-cols-1 gap-6 pb-6 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, columnIndex) => (
          <div key={columnIndex} className="min-w-0">
            <div className="mb-2 flex items-center justify-between gap-2">
              <Skeleton className="h-7 w-24 rounded-md" />
              <Skeleton className="h-4 w-12 rounded-md" />
            </div>
            <ul className="space-y-item">
              {Array.from({ length: 3 }).map((__, rowIndex) => (
                <li key={rowIndex}>
                  {/* Row: checkbox, size-8 thumbnail, name, slot count inside a bordered card. */}
                  <Card className="gap-0 overflow-hidden rounded-md py-0 shadow-none">
                    <div className="flex items-center gap-item p-nest">
                      <Skeleton className="size-5 rounded-sm" />
                      <Skeleton className="size-8 rounded-sm" />
                      <Skeleton className="h-5 flex-1 rounded-md" />
                      <Skeleton className="h-4 w-4 rounded-md" />
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="space-y-8">
        {Array.from({ length: 3 }).map((_, index) => (
          <article key={index} className="space-y-4">
            <Skeleton className="h-7 w-44 rounded-md" />
            <div className="grid gap-item sm:grid-cols-2 md:grid-cols-3">
              <Skeleton className="h-72 w-full rounded-lg" />
              <Skeleton className="h-72 w-full rounded-lg" />
              <Skeleton className="h-72 w-full rounded-lg" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
