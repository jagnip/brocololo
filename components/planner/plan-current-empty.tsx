import Link from "next/link";
import { CalendarPlus, ShoppingBasket } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";
import {
  PlanCurrentEmptyTopbar,
  type PlanCurrentEmptyBreadcrumbContext,
} from "@/components/planner/plan-current-empty-topbar";

type PlanCurrentEmptyProps = {
  /** Drives copy and top bar crumbs when this empty state is shown from plan vs groceries “current”. */
  emptyBreadcrumbContext: PlanCurrentEmptyBreadcrumbContext;
};

/** First-use state for Meal plan and All plans (no top bar or page wrapper). */
export function NoPlansEmptyState() {
  return (
    <EmptyState
      size="page"
      icon={CalendarPlus}
      title="No meal plans yet"
      description="Create your first plan to start scheduling meals."
      action={
        <Button asChild>
          <Link href={ROUTES.planCreate}>Create plan</Link>
        </Button>
      }
    />
  );
}

export function PlanCurrentEmpty({
  emptyBreadcrumbContext,
}: PlanCurrentEmptyProps) {
  return (
    <div className="page-container">
      <PlanCurrentEmptyTopbar context={emptyBreadcrumbContext} />
      {emptyBreadcrumbContext === "groceries" ? (
        <EmptyState
          size="page"
          icon={ShoppingBasket}
          title="No grocery lists yet"
          description="Grocery lists are generated from a meal plan. Create a plan first."
          action={
            <Button asChild>
              <Link href={ROUTES.planCreate}>Create plan</Link>
            </Button>
          }
        />
      ) : (
        <NoPlansEmptyState />
      )}
    </div>
  );
}
