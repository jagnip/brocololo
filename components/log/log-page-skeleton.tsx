import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors `LogActiveDayView` structure across breakpoints (pool + log + details). */
export function LogPageSkeleton({ showToolbar = true }: { showToolbar?: boolean }) {
  return (
    <article className="space-y-8" aria-busy="true" aria-label="Loading log">
      {/* Toolbar row: date picker + person selector (the Day/Summary switcher lives in the top bar). */}
      {showToolbar ? (
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-9 w-40 rounded-md sm:w-48" />
          <Skeleton className="h-9 w-32 rounded-md sm:w-44" />
        </div>
      ) : null}

      {/* Nutrition summary card: label + value in four cells (`LogNutritionSummary`). */}
      <Card className="gap-0 overflow-hidden py-0 shadow-rose-sm">
        <CardContent className="grid grid-cols-2 p-0 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="border-border px-4 py-4 even:border-l [&:nth-child(-n+2)]:border-b sm:border-b-0 sm:border-l sm:first:border-l-0"
            >
              {/* Heights equal the real label (text-xs) and value (text-lg) line boxes. */}
              <Skeleton className="h-4 w-16" />
              <Skeleton className="mt-1 h-7 w-24" />
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-6 2xl:grid 2xl:grid-cols-8 2xl:gap-2 2xl:items-stretch">
        <div className="space-y-2 2xl:col-span-2 2xl:min-h-0">
          <Skeleton className="h-7 w-36 rounded-md" />
          {/* Phones: one sideways row like LogPool, so the page doesn't jump when cards load. */}
          <div className="gap-2 max-md:flex max-md:overflow-hidden md:grid md:grid-cols-4 2xl:grid-cols-1">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-lg max-md:w-64 max-md:shrink-0" />
            ))}
          </div>
        </div>

        <div className="flex min-h-0 flex-col gap-item lg:grid lg:grid-cols-5 lg:content-start 2xl:col-span-6">
          <Skeleton className="h-7 w-20 rounded-md lg:col-span-5" />

          <div className="lg:col-span-2">
            <div className="grid items-stretch gap-item sm:grid-cols-2 lg:grid-cols-1">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-28 w-full rounded-lg" />
              ))}
            </div>
          </div>

          <div className="min-h-0 lg:col-span-3">
            <Skeleton className="h-96 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </article>
  );
}
