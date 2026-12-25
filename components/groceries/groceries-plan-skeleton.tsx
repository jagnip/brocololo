import { Skeleton } from "@/components/ui/skeleton";

/** Loading state for persisted groceries plan view (header + category sections). */
export function GroceriesPlanSkeleton() {
  return (
    <div className="space-y-6">
      {/* Persisted list header (`GroceriesPersistedList`): layout controls left, "show completed" switch right. */}
      <header className="flex items-center justify-between gap-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-6 w-40" />
      </header>

      <div className="space-y-8">
        {Array.from({ length: 3 }).map((_, index) => (
          <section key={index} className="space-y-3">
            <Skeleton className="h-6 w-40" />
            <ul className="flex flex-col">
              {Array.from({ length: 3 }).map((_, rowIndex) => (
                <li key={rowIndex} className="mb-tight">
                  <div className="rounded-md border border-border bg-card p-nest">
                    <div className="flex items-start gap-3">
                      <Skeleton className="size-8 rounded-md" />
                      <div className="flex-1 space-y-1">
                        <Skeleton className="h-5 w-48" />
                        <Skeleton className="h-4 w-24" />
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
