import type { ComponentProps, ReactNode } from "react";
import { ChevronsUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Choice-field styles on a Button (DESIGN.md Forms): card surface, input border, 14/16px regular
 * foreground value, muted placeholder, no hover tint, primary focus border + 3px ring at 25%.
 * Shared so SelectTrigger can use the same rule without being a Button.
 */
export const fieldTriggerClassName =
  "border-input bg-card px-3 text-left text-sm pointer-coarse:text-base font-normal text-foreground shadow-xs hover:border-input hover:bg-card hover:text-foreground focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/25 aria-invalid:border-destructive data-[placeholder=true]:text-muted-foreground";

type FieldTriggerProps = Omit<ComponentProps<typeof Button>, "variant" | "size"> & {
  /** `sm` is the 32px Inline role; default is the 36px Choice role (both 44px on touch). */
  size?: "default" | "sm";
  /** Shows the value in the muted placeholder colour. */
  placeholder?: boolean;
  /** Before the value: avatar, swatch or icon. */
  leading?: ReactNode;
  /** Trailing affordance. Defaults to ChevronsUpDown; pass `null` for none. Always full muted. */
  icon?: ReactNode;
  /** Value alignment inside the trigger. */
  align?: "start" | "center";
  /** Responsive visibility of the trailing icon only (e.g. `hidden sm:inline-flex`). */
  iconClassName?: string;
};

/**
 * The trigger of every popover-based Choice field (DatePicker, SearchableSelect, Log person/date).
 * Callers set width only; never restyle text, surface or focus.
 */
export function FieldTrigger({
  size = "default",
  placeholder = false,
  leading,
  icon,
  align = "start",
  iconClassName,
  className,
  children,
  ...props
}: FieldTriggerProps) {
  const trailing = icon === undefined ? <ChevronsUpDown /> : icon;
  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      data-slot="field-trigger"
      data-field-role={size === "sm" ? "inline" : "choice"}
      data-placeholder={placeholder || undefined}
      className={cn("w-full justify-between", fieldTriggerClassName, className)}
      {...props}
    >
      <span
        className={cn(
          "flex min-w-0 flex-1 items-center gap-2",
          align === "center" && "justify-center",
        )}
      >
        {leading}
        {children}
      </span>
      {trailing ? (
        <span
          data-slot="field-trigger-icon"
          className={cn("inline-flex shrink-0 items-center gap-1 text-muted-foreground", iconClassName)}
        >
          {trailing}
        </span>
      ) : null}
    </Button>
  );
}
