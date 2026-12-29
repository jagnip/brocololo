import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlanHistoryList } from "@/components/planner/plan-history-list";
import { TopbarConfigController } from "@/components/topbar-config";
import { requireUser } from "@/lib/auth/session";
import { ROUTES } from "@/lib/constants";
import { getPlans } from "@/lib/db/planner";
import { groupPlanHistory } from "@/lib/planner/plan-history";

export default async function AllPlansPage() {
  const { id: userId } = await requireUser();
  const plans = await getPlans(userId);
  const groups = groupPlanHistory(plans);

  return (
    <div className="page-container">
      <TopbarConfigController
        config={{
          breadcrumbs: [{ label: "Meal plan", href: ROUTES.planCurrent }, { label: "All plans" }],
          actions: [
            {
              id: "create-plan",
              label: "Create plan",
              href: ROUTES.planCreate,
              variant: "outline",
              size: "default",
              icon: <Plus />,
            },
          ],
        }}
      />
      <PlanHistoryList
        groups={groups}
        hrefFor={(plan) => ROUTES.planView(plan.id)}
        empty={
          <section className="rounded-lg border border-border bg-card p-6 text-card-foreground shadow-xs" aria-labelledby="all-plans-empty">
            <div className="flex flex-col gap-3">
              <h2 id="all-plans-empty" className="type-title">No plans yet</h2>
              <p className="type-body text-muted-foreground">Create your first plan to start scheduling meals.</p>
              <div>
                <Button asChild>
                  <Link href={ROUTES.planCreate}>Create new plan</Link>
                </Button>
              </div>
            </div>
          </section>
        }
      />
    </div>
  );
}
