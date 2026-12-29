import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { PlanHistoryGroup, PlanHistorySource } from "@/lib/planner/plan-history";

const STATUS_LABEL = { current: "This week", upcoming: "Upcoming" } as const;

/**
 * Month-grouped plan list shared by All plans and Past lists. Rows use the Catalog list-row
 * surface; the whole row is the link because each row has exactly one destination.
 */
export function PlanHistoryList<T extends PlanHistorySource>({
  groups,
  hrefFor,
  detailFor,
  empty,
}: {
  groups: PlanHistoryGroup<T>[];
  hrefFor: (plan: T) => string;
  detailFor?: (plan: T) => ReactNode;
  empty: ReactNode;
}) {
  if (groups.length === 0) return <>{empty}</>;

  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => (
        <section key={group.key} aria-labelledby={`plan-history-${group.key}`} className="flex flex-col gap-item">
          <h2 id={`plan-history-${group.key}`} className="type-label text-muted-foreground">
            {group.title}
          </h2>
          <ul className="flex flex-col gap-tight">
            {group.rows.map((row) => (
              <li key={row.plan.id}>
                <Link
                  href={hrefFor(row.plan)}
                  className="flex min-h-12 items-center justify-between gap-item rounded-md border border-border bg-card p-nest outline-none transition-colors hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 active:bg-muted/40"
                >
                  <span className="flex min-w-0 flex-wrap items-center gap-item">
                    <span className="type-title tabular-nums text-foreground">{row.label}</span>
                    {row.status !== "past" ? <Badge variant="secondary">{STATUS_LABEL[row.status]}</Badge> : null}
                  </span>
                  <span className="flex shrink-0 items-center gap-item text-muted-foreground">
                    {detailFor ? detailFor(row.plan) : null}
                    <ChevronRight className="size-4" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
