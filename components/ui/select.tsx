"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, ChevronsUpDown, X } from "lucide-react";

import { cn } from "@/lib/utils";

type SelectClearContextValue = {
  value?: string;
  disabled: boolean;
  onValueChange?: (nextValue: string) => void;
  allowInlineClear: boolean;
};

const SelectClearContext = React.createContext<SelectClearContextValue | null>(null);

export function shouldShowSelectClearButton(params: {
  value?: string;
  disabled?: boolean;
  onValueChange?: (nextValue: string) => void;
  allowInlineClear?: boolean;
}) {
  // Consumers can opt out of clear UI for non-clearable select instances.
  return Boolean(
    (params.allowInlineClear ?? true) &&
      params.value &&
      !params.disabled &&
      params.onValueChange,
  );
}

type SelectInlineClearEvent = {
  preventDefault: () => void;
  stopPropagation: () => void;
};

// Keep clear interaction in one place so behavior stays stable across refactors.
export function handleSelectInlineClear(params: {
  event: SelectInlineClearEvent;
  onValueChange?: (nextValue: string) => void;
}) {
  params.event.preventDefault();
  params.event.stopPropagation();
  params.onValueChange?.("");
}

function Select({
  allowInlineClear = true,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Root> & {
  allowInlineClear?: boolean;
}) {
  return (
    <SelectClearContext.Provider
      value={{
        value: props.value,
        disabled: Boolean(props.disabled),
        onValueChange: props.onValueChange,
        allowInlineClear,
      }}
    >
      <SelectPrimitive.Root data-slot="select" {...props} />
    </SelectClearContext.Provider>
  );
}

function SelectGroup({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />;
}

function SelectValue({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />;
}

function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
  size?: "sm" | "default";
}) {
  const clearContext = React.useContext(SelectClearContext);
  const showClearButton = shouldShowSelectClearButton({
    value: clearContext?.value,
    disabled: clearContext?.disabled ?? props.disabled,
    onValueChange: clearContext?.onValueChange,
    allowInlineClear: clearContext?.allowInlineClear,
  });

  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      data-field-role={size === "sm" ? "inline" : "choice"}
      className={cn(
        // bg-card (--card) is pure white; bg-transparent showed the rose-tinted page bg through.
        "border-input text-foreground font-normal data-[placeholder]:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground focus:border-primary focus:ring-primary/25 aria-invalid:border-destructive bg-card flex w-fit items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm pointer-coarse:text-base whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-9 data-[size=sm]:h-8 pointer-coarse:data-[size=default]:h-11 pointer-coarse:data-[size=sm]:h-11 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      {children}
      <span className="ml-auto inline-flex items-center gap-1">
        {showClearButton ? (
          <span
            role="button"
            aria-label="Clear selection"
            className="inline-flex cursor-pointer items-center justify-center rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
            onPointerDown={(event) => {
              // Use a non-button element to avoid nesting interactive button elements.
              handleSelectInlineClear({
                event,
                onValueChange: clearContext?.onValueChange,
              });
            }}
          >
            <X className="size-3.5" />
          </span>
        ) : null}
        <SelectPrimitive.Icon asChild>
          {/* Keep trigger affordance consistent with searchable selects. */}
          <ChevronsUpDown className="size-4 text-muted-foreground" />
        </SelectPrimitive.Icon>
      </span>
    </SelectPrimitive.Trigger>
  );
}

function SelectContent({
  className,
  children,
  position = "popper",
  align = "center",
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        className={cn(
          "bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 relative z-50 max-h-(--radix-select-content-available-height) min-w-[8rem] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border shadow-md",
          position === "popper" &&
            "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
          className
        )}
        position={position}
        align={align}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn(
            "p-1",
            position === "popper" &&
              "h-[var(--radix-select-trigger-height)] w-full min-w-[calc(var(--radix-select-trigger-width)-2px)] scroll-my-1"
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("text-muted-foreground px-2 py-1.5 text-xs", className)}
      {...props}
    />
  );
}

function SelectItem({
  className,
  children,
  indicatorPosition = "right",
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item> & {
  /** Where the selected checkmark appears (breadcrumb menus use left). */
  indicatorPosition?: "left" | "right";
}) {
  const indicatorOnLeft = indicatorPosition === "left";

  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        // Match input text; rose highlight is background-only.
        "text-foreground focus:bg-accent focus:text-foreground [&_svg:not([class*='text-'])]:text-muted-foreground relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pointer-coarse:min-h-11 text-sm pointer-coarse:text-base outline-hidden select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        indicatorOnLeft ? "pl-8 pr-2" : "pr-8 pl-2",
        className
      )}
      {...props}
    >
      <span
        data-slot="select-item-indicator"
        className={cn(
          "absolute flex size-3.5 items-center justify-center",
          indicatorOnLeft ? "left-2" : "right-2",
        )}
      >
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="size-4" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("bg-border pointer-events-none -mx-1 my-1 h-px", className)}
      {...props}
    />
  );
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn(
        "flex cursor-default items-center justify-center py-1",
        className
      )}
      {...props}
    >
      <ChevronUpIcon className="size-4" />
    </SelectPrimitive.ScrollUpButton>
  );
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn(
        "flex cursor-default items-center justify-center py-1",
        className
      )}
      {...props}
    >
      <ChevronDownIcon className="size-4" />
    </SelectPrimitive.ScrollDownButton>
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
