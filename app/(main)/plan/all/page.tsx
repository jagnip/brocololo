import { Plus } from "lucide-react";
import { NoPlansEmptyState } from "@/components/planner/plan-current-empty";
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
        empty={<NoPlansEmptyState />}
      />
    </div>
  );
}
