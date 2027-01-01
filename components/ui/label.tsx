"use client";

import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { CircleHelp, Info } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type LabelProps = React.ComponentProps<typeof LabelPrimitive.Root> & {
  tooltip?: React.ReactNode;
  tooltipAriaLabel?: string;
  tooltipContentClassName?: string;
  /** `help` shows a ? icon; `info` is the default. */
  tooltipIcon?: "info" | "help";
  /** Appends a muted sentence-case "optional" marker; accessible name stays "Label (optional)". */
  optional?: boolean;
};

function Label({
  className,
  tooltip,
  tooltipAriaLabel = "Show field guidance",
  tooltipContentClassName,
  tooltipIcon = "info",
  optional = false,
  children,
  ...props
}: LabelProps) {
  const TooltipIcon = tooltipIcon === "help" ? CircleHelp : Info;
  const label = (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "flex items-center gap-2 type-overline text-muted-foreground select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
      {optional ? (
        <>
          {" "}
          {/* Eyebrow exception: the marker stays sentence case and regular weight so it reads as a note, not part of the label. */}
          <span className="ms-1 type-caption normal-case text-muted-foreground">
            <span className="sr-only">(</span>optional<span className="sr-only">)</span>
          </span>
        </>
      ) : null}
    </LabelPrimitive.Root>
  );

  if (!tooltip) {
    return label;
  }

  return (
    <span className="inline-flex items-center gap-1">
      {label}
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="inline-flex h-auto w-auto items-center px-1 py-0 text-muted-foreground outline-none [&_svg]:size-4 focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-primary focus-visible:ring-[3px] focus-visible:ring-primary/25"
              aria-label={tooltipAriaLabel}
            >
              <TooltipIcon strokeWidth={1.75} />
            </button>
          </TooltipTrigger>
          <TooltipContent className={cn("max-w-xs", tooltipContentClassName)}>
            {/* Labels own short guidance copy so forms can opt into tooltips consistently. */}
            {typeof tooltip === "string" ? <p>{tooltip}</p> : tooltip}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </span>
  );
}

export { Label };
export type { LabelProps };
