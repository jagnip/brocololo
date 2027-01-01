import Link from "next/link";
import { ShoppingBasket } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { PlanHistoryList } from "@/components/planner/plan-history-list";
import { TopbarConfigController } from "@/components/topbar-config";
import { requireUser } from "@/lib/auth/session";
import { ROUTES } from "@/lib/constants";
import { getShoppingListHistory } from "@/lib/db/shopping-list";
import { groupPlanHistory } from "@/lib/planner/plan-history";

export default async function PastGroceryListsPage() {
  const { id: userId } = await requireUser();
  const lists = await getShoppingListHistory(userId);
  const groups = groupPlanHistory(lists);

  return (
    <div className="page-container">
      <TopbarConfigController
        config={{
          breadcrumbs: [{ label: "Groceries", href: ROUTES.groceriesCurrent }, { label: "Past lists" }],
          actions: [],
        }}
      />
      <PlanHistoryList
        groups={groups}
        hrefFor={(list) => ROUTES.groceriesView(list.id)}
        detailFor={(list) => (
          <span className="type-body tabular-nums">
            {list.itemCount} {list.itemCount === 1 ? "item" : "items"}
          </span>
        )}
        empty={
          <EmptyState
            size="page"
            icon={ShoppingBasket}
            title="No past grocery lists"
            description="Open a meal plan and choose Generate grocery list from its actions menu."
            action={
              <Button asChild variant="outline">
                <Link href={ROUTES.planCurrent}>Go to meal plan</Link>
              </Button>
            }
          />
        }
      />
    </div>
  );
}
