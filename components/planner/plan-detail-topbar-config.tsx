"use client";

import { useMemo } from "react";
import { TopbarConfigController } from "@/components/topbar-config";
import { ROUTES } from "@/lib/constants";
import { PLAN_TOPBAR_ACTIONS } from "@/components/planner/plan-topbar-config";
import { usePlanTopbarState } from "@/components/planner/plan-topbar-state-context";
import { Pencil } from "lucide-react";

type PlanDetailTopbarConfigProps = {
  planDateRangeLabel: string;
  surface?: "plan" | "log";
  /** The plan the Plan tab opens on (mobile: no back button). */
  isTabRoot?: boolean;
};

/** Plan detail: Create plan + overflow actions. The date crumb is static; other plans live in All plans. */
export function PlanDetailTopbarConfig({
  planDateRangeLabel,
  surface = "plan",
  isTabRoot = false,
}: PlanDetailTopbarConfigProps) {
  const { state } = usePlanTopbarState();

  const generateGroceryLabel = state.isGenerating
    ? "Generating…"
    : state.isLoadingMeals
      ? "Loading…"
      : "Generate grocery list";

  const config = useMemo(
    () => ({
      actions: surface === "log"
        ? state.onEditPresets
          ? [{
              id: "manage-presets",
              label: "Manage usuals",
              variant: "outline" as const,
              icon: <Pencil />,
              onClick: state.onEditPresets,
            }]
          : []
        : PLAN_TOPBAR_ACTIONS,
      overflowMenu: surface === "log" ? undefined : {
        ariaLabel: "Meal plan actions",
        items: [
          {
            id: "edit-dates",
            label: "Edit dates",
            disabled: state.isEditDatesDisabled,
            onSelect: state.onEditDates,
          },
          {
            id: "generate-grocery-list",
            label: generateGroceryLabel,
            disabled:
              state.isGenerateDisabled ||
              state.isGenerating ||
              state.isLoadingMeals ||
              state.isDeleting,
            onSelect: state.onGenerateGroceryList,
          },
          {
            id: "delete-plan",
            label: "Delete plan",
            destructive: true,
            disabled: state.isDeleteDisabled || state.isDeleting,
            onSelect: state.onDeletePlan,
          },
        ],
      },
      back: surface === "plan" && isTabRoot ? null : undefined,
      breadcrumbs: [
        { label: surface === "log" ? "Log" : "Meal plan", href: surface === "log" ? ROUTES.logCurrent : ROUTES.planCurrent },
        // Other plans are reached through All plans, so that's where back leads.
        ...(surface === "plan" && !isTabRoot ? [{ label: "All plans", href: ROUTES.planAll }] : []),
        { label: planDateRangeLabel },
      ],
    }),
    [
      generateGroceryLabel,
      isTabRoot,
      surface,
      planDateRangeLabel,
      state.isDeleteDisabled,
      state.isDeleting,
      state.isEditDatesDisabled,
      state.isGenerateDisabled,
      state.isGenerating,
      state.isLoadingMeals,
      state.onDeletePlan,
      state.onEditDates,
      state.onEditPresets,
      state.onGenerateGroceryList,
    ],
  );

  return <TopbarConfigController config={config} />;
}
