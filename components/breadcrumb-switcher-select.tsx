"use client";

import { ChevronDown } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type BreadcrumbSwitcherOption = { id: string; label: string };

type BreadcrumbSwitcherSelectProps = {
  value: string;
  onValueChange: (value: string) => void;
  options: BreadcrumbSwitcherOption[];
  /** Shown until the selected option resolves. */
  placeholder: string;
  ariaLabel: string;
};

/** Breadcrumb-styled Select used for the current crumb (plans, saved lists). */
export function BreadcrumbSwitcherSelect({
  value,
  onValueChange,
  options,
  placeholder,
  ariaLabel,
}: BreadcrumbSwitcherSelectProps) {
  return (
    <Select value={value} onValueChange={onValueChange} allowInlineClear={false}>
      <SelectTrigger
        aria-label={ariaLabel}
        aria-current="page"
        className={cn(
          // Breadcrumb look: hug content width; truncate only when the header is tight.
          "h-auto w-fit max-w-full min-w-0 justify-start gap-0.5 border-0 bg-transparent p-0 shadow-none",
          "font-medium hover:bg-transparent hover:underline underline-offset-2 dark:hover:bg-transparent",
          "focus-visible:ring-ring/50 data-[size=default]:h-auto data-[size=sm]:h-auto",
          // Hide the default ChevronsUpDown icon row from SelectTrigger.
          "[&>span:last-child]:hidden",
        )}
      >
        {/* Radix Select requires SelectValue inside the trigger to open reliably. */}
        <span className="inline-flex min-w-0 max-w-full items-center gap-0.5">
          <SelectValue className="min-w-0 truncate" placeholder={placeholder} />
          <ChevronDown className="size-3.5 shrink-0 opacity-60" aria-hidden />
        </span>
      </SelectTrigger>
      <SelectContent
        align="start"
        position="popper"
        sideOffset={4}
        className={cn(
          // Hug longest option label; don't stretch to the breadcrumb flex slot width.
          "w-auto min-w-0",
          "[&_[data-radix-select-viewport]]:h-auto [&_[data-radix-select-viewport]]:w-auto [&_[data-radix-select-viewport]]:min-w-0",
        )}
      >
        {options.map((option) => (
          <SelectItem key={option.id} value={option.id}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
