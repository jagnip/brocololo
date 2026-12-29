import { notFound } from "next/navigation";
import { List, Refrigerator } from "lucide-react";
import { getPlanSummaryById, getPlansCached } from "@/lib/db/planner";
import { resolveCurrentPlanFromList } from "@/lib/planner/resolve-current-plan";
import { MobileSectionLinks } from "@/components/mobile-section-links";
import { ROUTES } from "@/lib/constants";
import { formatDateRangeLabel } from "@/lib/format-date-range-label";
import { PlanDetailTopbarConfig } from "@/components/planner/plan-detail-topbar-config";
import { requireUser } from "@/lib/auth/session";

/** Server entry from `app/plan/[planId]/layout.tsx` so the top bar persists across plan switches. */
export async function PlanTopbar({ planId, surface = "plan" }: { planId: string; surface?: "plan" | "log" }) {
  const { id: userId } = await requireUser();
  const [current, allPlans] = await Promise.all([
    getPlanSummaryById(userId, planId),
    getPlansCached(userId),
  ]);
  if (!current) notFound();

  const planDateRangeLabel = formatDateRangeLabel(
    new Date(current.startDate),
    new Date(current.endDate),
  );

  // The plan the Plan tab opens on is the tab root: no back button, shortcuts to its sub-screens on mobile.
  const isTabRoot = resolveCurrentPlanFromList(allPlans)?.id === planId;

  return (
    <>
      <PlanDetailTopbarConfig
        planDateRangeLabel={planDateRangeLabel}
        surface={surface}
        isTabRoot={isTabRoot}
      />
      {surface === "plan" && isTabRoot ? (
        <MobileSectionLinks
          links={[
            { href: ROUTES.planAll, label: "All plans", icon: <List /> },
            { href: ROUTES.storage, label: "Rolling meals", icon: <Refrigerator /> },
          ]}
        />
      ) : null}
    </>
  );
}
