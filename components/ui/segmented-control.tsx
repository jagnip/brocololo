import type { ComponentProps, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { getSegmentedFilterSurfaceClassName } from "@/components/ui/segmented-filter-button";
import { cn } from "@/lib/utils";

export type SegmentedControlOption<T extends string | boolean | number> = {
  value: T;
  label: ReactNode;
};

type SegmentedControlProps<T extends string | boolean | number> = Omit<
  ComponentProps<"div">,
  "children" | "onChange"
> & {
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<SegmentedControlOption<T>>;
  "aria-label": string;
};

/**
 * Joined two-or-more-option toggle: outline Buttons in a ButtonGroup, with the shared
 * selected surface. Height, text, hover and focus all come from Button.
 */
export function SegmentedControl<T extends string | boolean | number>({
  value,
  onChange,
  options,
  className,
  "aria-label": ariaLabel,
  ...props
}: SegmentedControlProps<T>) {
  return (
    <ButtonGroup role="radiogroup" aria-label={ariaLabel} className={className} {...props}>
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Button
            key={String(option.value)}
            type="button"
            variant="outline"
            role="radio"
            aria-checked={selected}
            data-selected={selected}
            onClick={() => onChange(option.value)}
            className={cn("min-w-[4.5rem] flex-1 px-3", getSegmentedFilterSurfaceClassName(selected))}
          >
            {option.label}
          </Button>
        );
      })}
    </ButtonGroup>
  );
}
