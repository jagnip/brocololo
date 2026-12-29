import { notFound } from "next/navigation";
import { GroceriesTopbarConfig } from "@/components/groceries/groceries-topbar-config";
import { List, History } from "lucide-react";
import { MobileSectionLinks } from "@/components/mobile-section-links";
import { ROUTES } from "@/lib/constants";
import { getPlanSummaryById, getPlansCached } from "@/lib/db/planner";
import { getCurrentGroceriesPlanId, getShoppingListByPlanId } from "@/lib/db/shopping-list";
import { formatDateRangeLabel } from "@/lib/format-date-range-label";
import { requireUser } from "@/lib/auth/session";

/** Server entry from `app/groceries/[planId]/layout.tsx` so the top bar persists across plan switches. */
export async function GroceriesTopbar({ planId }: { planId: string }) {
  const { id: userId } = await requireUser();
  const [current, list, plans] = await Promise.all([
    getPlanSummaryById(userId, planId),
    getShoppingListByPlanId(userId, planId),
    getPlansCached(userId),
  ]);
  const isTabRoot = (await getCurrentGroceriesPlanId(userId, plans[0]?.id ?? null)) === planId;
  if (!current) notFound();
  const canEdit = !!(list && list.items.length > 0);

  const planDateRangeLabel = formatDateRangeLabel(
    new Date(current.startDate),
    new Date(current.endDate),
  );

  return (
    <>
      <GroceriesTopbarConfig
        planId={planId}
        planDateRangeLabel={planDateRangeLabel}
        canEdit={canEdit}
        isTabRoot={isTabRoot}
      />
      {isTabRoot ? (
        <MobileSectionLinks
          links={[
            { href: ROUTES.groceriesPast, label: "Past lists", icon: <History /> },
            { href: ROUTES.savedLists, label: "Saved lists", icon: <List /> },
          ]}
        />
      ) : null}
    </>
  );
}
