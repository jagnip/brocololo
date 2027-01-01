import Link from "next/link";
import { ShoppingBasket } from "lucide-react";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { GroceriesViewShell } from "@/components/groceries/groceries-view-shell";
import { getPlanDateRangeById } from "@/lib/db/planner";
import { getShoppingListByPlanId } from "@/lib/db/shopping-list";
import { getGroceryCategories } from "@/lib/db/ingredients";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";
import { requireUser } from "@/lib/auth/session";

export default async function GroceriesPlanPage({
  params,
}: {
  params: Promise<{ planId: string }>;
}) {
  const { planId } = await params;
  const { id: userId } = await requireUser();

  const [dateRange, list, categories] = await Promise.all([
    getPlanDateRangeById(userId, planId),
    getShoppingListByPlanId(userId, planId),
    getGroceryCategories(),
  ]);

  if (!dateRange) {
    notFound();
  }

  return (
    <div className="page-container space-y-8 pb-8">
      {list && list.items.length > 0 ? (
        <GroceriesViewShell
          key={planId}
          list={list}
          categories={categories.map((category) => ({
            id: category.id,
            name: category.name,
          }))}
        />
      ) : (
        <EmptyState
          size="page"
          icon={ShoppingBasket}
          title="No grocery list for this plan"
          description="Open the plan and choose Generate grocery list from its actions menu."
          action={
            <Button asChild>
              <Link href={ROUTES.planView(planId)}>Go to plan</Link>
            </Button>
          }
        />
      )}
    </div>
  );
}
