"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  usePlanNavigation,
  type PlanNavigationKind,
} from "@/components/planner/use-plan-navigation";
import type { PlanSwitcherOption } from "@/lib/planner/plan-switcher-options";
import { BreadcrumbSwitcherSelect } from "@/components/breadcrumb-switcher-select";

type PlanSwitcherSelectProps = {
  options: PlanSwitcherOption[];
  currentId: string;
  kind: PlanNavigationKind;
  variant: "breadcrumb" | "default";
  /** Breadcrumb variant: current crumb text; used for single-plan static display. */
  label?: string;
  ariaLabel: string;
};

/** Shared plan switcher — breadcrumb crumb or default Select styling. */
export function PlanSwitcherSelect({
  options,
  currentId,
  kind,
  variant,
  label,
  ariaLabel,
}: PlanSwitcherSelectProps) {
  const { optimisticId, handleValueChange } = usePlanNavigation({
    currentPlanId: currentId,
    kind,
  });

  // Single plan: nothing to switch to — breadcrumb shows static text; default hides the control.
  if (options.length <= 1) {
    if (variant === "breadcrumb") {
      return (
        <span
          role="link"
          aria-disabled="true"
          aria-current="page"
          className="block min-w-0 truncate text-foreground font-medium"
        >
          {label}
        </span>
      );
    }
    return null;
  }

  if (variant === "breadcrumb") {
    return (
      <BreadcrumbSwitcherSelect
        value={optimisticId}
        onValueChange={handleValueChange}
        options={options}
        placeholder={label ?? ""}
        ariaLabel={ariaLabel}
      />
    );
  }

  return (
    <Select
      value={optimisticId}
      onValueChange={handleValueChange}
      allowInlineClear={false}
    >
      <SelectTrigger
        aria-label={ariaLabel}
        className="w-36 min-w-0 max-w-[45vw] sm:w-full sm:min-w-48 sm:max-w-md"
      >
        <SelectValue className="truncate" placeholder="Select a plan" />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.id} value={option.id}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
