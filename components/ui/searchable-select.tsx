"use client";

import * as React from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import Link from "next/link";

import { FieldTrigger } from "@/components/ui/field-trigger";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type SearchableSelectOption = {
  value: string;
  label: string;
  detailsText?: string;
  searchText?: string;
  icon?: string | null;
};

type SearchableSelectProps = {
  options: SearchableSelectOption[];
  value: string | null | undefined;
  onValueChange: (next: string | null) => void;
  placeholder: string;
  searchPlaceholder: string;
  emptyLabel: string;
  disabled?: boolean;
  /** Locked display: same look as enabled, but popover cannot open and clear is hidden. */
  readOnly?: boolean;
  allowClear?: boolean;
  clearLabel?: string;
  onCreateOption?: (searchTerm: string) => void;
  createOptionLabel?: (searchTerm: string) => string;
  renderIcon?: (option: SearchableSelectOption) => React.ReactNode;
  renderLabel?: (option: SearchableSelectOption) => React.ReactNode;
  /** Closed trigger only; dropdown rows still use `renderLabel` (or default). Keeps compact one-line triggers. */
  renderTriggerLabel?: (option: SearchableSelectOption) => React.ReactNode;
  /** When set for the selected option, the trigger label becomes a link (e.g. ingredient edit page). */
  getSelectedOptionHref?: (option: SearchableSelectOption) => string | null | undefined;
  triggerIcon?: React.ReactNode;
  size?: "default" | "sm";
  className?: string;
  /** Shows the destructive border, like Input and Select. */
  "aria-invalid"?: boolean;
  /** A combobox takes its name from a label, not its content; set this when no visible label points at it. */
  "aria-label"?: string;
  /** Id of the error message for an invalid field. */
  "aria-describedby"?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

// Keep selection lookup testable outside the component rendering layer.
export function getSelectedOption(
  options: SearchableSelectOption[],
  value: string | null | undefined,
) {
  if (!value) {
    return null;
  }

  return options.find((option) => option.value === value) ?? null;
}

// Keep command value composition centralized so search behavior stays consistent.
export function getCommandItemValue(option: SearchableSelectOption) {
  return `${option.label} ${option.searchText ?? ""}`.trim();
}

// Keep clear-action visibility logic explicit and testable.
export function shouldShowClearAction(params: {
  allowClear: boolean;
  value: string | null | undefined;
}) {
  return Boolean(params.allowClear && params.value);
}

export function shouldShowInlineClearButton(params: {
  disabled: boolean;
  showClearAction: boolean;
}) {
  return Boolean(!params.disabled && params.showClearAction);
}

export function shouldRenderSearchableSelectIcon(params: {
  option: SearchableSelectOption | null;
  hasRenderIcon: boolean;
}) {
  return Boolean(params.option && params.hasRenderIcon);
}

// Keep create-option visibility deterministic and testable for selector UX.
export function shouldShowCreateOption(params: {
  options: SearchableSelectOption[];
  searchTerm: string;
}) {
  const normalizedSearch = params.searchTerm.trim().toLowerCase();
  if (!normalizedSearch) {
    return false;
  }

  return !params.options.some(
    (option) => option.label.trim().toLowerCase() === normalizedSearch,
  );
}

function DefaultSearchableSelectLabel({
  option,
}: {
  option: SearchableSelectOption;
}) {
  const detailsText = option.detailsText;
  const detailsSuffix = detailsText ? ` (${detailsText})` : "";
  const name =
    detailsSuffix && option.label.endsWith(detailsSuffix)
      ? option.label.slice(0, -detailsSuffix.length)
      : option.label;

  return (
    <>
      {name}
      {detailsText ? (
        // Muted detail text mirrors the design-system treatment for secondary metadata.
        <span className="text-muted-foreground"> ({detailsText})</span>
      ) : null}
    </>
  );
}

export function SearchableSelect({
  options,
  value,
  onValueChange,
  placeholder,
  searchPlaceholder,
  emptyLabel,
  disabled = false,
  readOnly = false,
  allowClear = true,
  clearLabel = "Clear selection",
  onCreateOption,
  createOptionLabel = (searchTerm) => `Create "${searchTerm}"`,
  renderIcon,
  renderLabel,
  renderTriggerLabel,
  getSelectedOptionHref,
  triggerIcon,
  size = "default",
  className,
  "aria-invalid": ariaInvalid,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedBy,
  open: openProp,
  onOpenChange,
}: SearchableSelectProps) {
  const triggerUsesListStyleLabel = Boolean(renderLabel && !renderTriggerLabel);
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const isOpenControlled = openProp !== undefined;
  const open = isOpenControlled ? openProp : uncontrolledOpen;
  const setOpen = React.useCallback(
    (next: boolean | ((current: boolean) => boolean)) => {
      if (readOnly) {
        return;
      }
      const resolved =
        typeof next === "function"
          ? next(isOpenControlled ? (openProp ?? false) : uncontrolledOpen)
          : next;
      if (!isOpenControlled) {
        setUncontrolledOpen(resolved);
      }
      onOpenChange?.(resolved);
    },
    [isOpenControlled, onOpenChange, openProp, readOnly, uncontrolledOpen],
  );
  const [searchValue, setSearchValue] = React.useState("");
  const popoverContentRef = React.useRef<HTMLDivElement | null>(null);
  const commandListRef = React.useRef<HTMLDivElement | null>(null);

  const selectedOption = getSelectedOption(options, value);
  const showClearAction = shouldShowClearAction({
    allowClear: allowClear && !readOnly,
    value,
  });
  const showInlineClearButton = shouldShowInlineClearButton({
    disabled: disabled || readOnly,
    showClearAction,
  });
  const trimmedSearchValue = searchValue.trim();
  const showCreateAction = Boolean(
    onCreateOption &&
      shouldShowCreateOption({
        options,
        searchTerm: trimmedSearchValue,
      }),
  );

  const selectedHref =
    selectedOption && getSelectedOptionHref
      ? getSelectedOptionHref(selectedOption)
      : null;

  const selectedTriggerLabel = selectedOption
    ? renderTriggerLabel?.(selectedOption) ??
      renderLabel?.(selectedOption) ?? (
        <DefaultSearchableSelectLabel option={selectedOption} />
      )
    : placeholder;

  const clearButton = showInlineClearButton ? (
    <span
      role="button"
      aria-label={clearLabel}
      className="inline-flex cursor-pointer items-center justify-center rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
      onPointerDown={(event) => {
        // Keep inline clear from toggling popover open/close.
        event.preventDefault();
        event.stopPropagation();
      }}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onValueChange(null);
        setOpen(false);
      }}
    >
      {/* Match clear icon sizing with the standard Select component. */}
      <X className="size-3.5" />
    </span>
  ) : null;

  const chevronButton = triggerIcon ?? (
    <ChevronsUpDown className="size-4 text-muted-foreground" />
  );

  const triggerSizeClass = size === "sm" ? "min-h-8 pointer-coarse:min-h-11 text-sm pointer-coarse:text-base" : "min-h-9 pointer-coarse:min-h-11 text-sm pointer-coarse:text-base";
  // Field role contract (DESIGN.md Forms): Choice by default, Inline when compact.
  const fieldRole = size === "sm" ? "inline" : "choice";

  React.useEffect(() => {
    if (!open) {
      setSearchValue("");
      return;
    }

    // Focus the cmdk input after popover content is mounted and painted.
    const raf = requestAnimationFrame(() => {
      const input =
        popoverContentRef.current?.querySelector<HTMLInputElement>(
          '[data-slot="command-input"]',
        ) ??
        null;
      input?.focus();
      input?.select();
    });

    return () => cancelAnimationFrame(raf);
  }, [open]);

  // cmdk reorders matching items in the DOM on each keystroke and may scrollIntoView
  // the active row; without a post-paint reset, the list stays stuck at the bottom.
  React.useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => {
      commandListRef.current?.scrollTo({ top: 0 });
    });
    return () => cancelAnimationFrame(id);
  }, [open, searchValue, options.length, showCreateAction]);

  return (
    <Popover open={readOnly ? false : open} onOpenChange={setOpen}>
      {selectedHref ? (
        <PopoverTrigger asChild>
          <div
            role="combobox"
            aria-expanded={open}
            aria-invalid={ariaInvalid || undefined}
            aria-label={ariaLabel}
            aria-describedby={ariaDescribedBy}
            data-field-role={fieldRole}
            className={cn(
              // Focus belongs to the outer box: primary border + 3px primary ring at 25%.
              "flex w-full min-w-0 items-stretch overflow-hidden rounded-md border border-input bg-card font-normal text-foreground shadow-xs transition-[color,box-shadow] focus-within:border-primary focus-within:ring-[3px] focus-within:ring-primary/25 aria-invalid:border-destructive",
              triggerSizeClass,
              disabled && "cursor-not-allowed opacity-50",
              className,
            )}
          >
            <Link
              href={selectedHref}
              className={cn(
                "group/trigger flex min-w-0 flex-1 items-center gap-2 px-3 py-2 outline-none",
                triggerUsesListStyleLabel ? "items-start" : "items-center",
                disabled && "pointer-events-none",
              )}
              onClick={(event) => event.stopPropagation()}
            >
              {shouldRenderSearchableSelectIcon({
                option: selectedOption,
                hasRenderIcon: Boolean(renderIcon),
              }) ? (
                <span className="shrink-0">{renderIcon?.(selectedOption!)}</span>
              ) : null}
              <span
                className={cn(
                  triggerUsesListStyleLabel
                    ? "min-w-0 flex-1 text-left"
                    : "min-w-0 truncate",
                )}
              >
                {selectedTriggerLabel}
              </span>
            </Link>
            <div className="flex shrink-0 items-center gap-1 border-l border-input px-2">
              {clearButton}
              <button
                type="button"
                disabled={disabled}
                aria-label="Open options"
                className="inline-flex items-center justify-center rounded-sm text-muted-foreground hover:text-foreground disabled:pointer-events-none"
                onClick={() => setOpen((current) => !current)}
              >
                {chevronButton}
              </button>
            </div>
          </div>
        </PopoverTrigger>
      ) : (
        <PopoverTrigger asChild>
          <FieldTrigger
            size={size === "sm" ? "sm" : "default"}
            role="combobox"
            aria-expanded={open}
            aria-invalid={ariaInvalid || undefined}
            aria-label={ariaLabel}
            aria-describedby={ariaDescribedBy}
            disabled={disabled}
            placeholder={!selectedOption}
            leading={
              shouldRenderSearchableSelectIcon({
                option: selectedOption,
                hasRenderIcon: Boolean(renderIcon),
              }) ? (
                <span className="shrink-0">{renderIcon?.(selectedOption!)}</span>
              ) : undefined
            }
            icon={
              <>
                {clearButton}
                {chevronButton}
              </>
            }
            className={cn(
              triggerUsesListStyleLabel && "[&>span:first-child]:items-start",
              readOnly && "cursor-default",
              className,
            )}
          >
            <span
              className={cn(
                triggerUsesListStyleLabel ? "min-w-0 flex-1 text-left" : "min-w-0 truncate",
              )}
            >
              {selectedTriggerLabel}
            </span>
          </FieldTrigger>
        </PopoverTrigger>
      )}

      <PopoverContent
        ref={popoverContentRef}
        align="start"
        // Dialog scroll-lock (RemoveScroll) can eat wheel events on portaled popovers; keep scrolling here.
        onWheel={(event) => event.stopPropagation()}
        className={cn(
          "flex w-(--radix-popover-trigger-width) flex-col overflow-hidden p-0",
          // Cap height to viewport so cmdk list gets a bounded flex child and can scroll (esp. inside modals).
          "max-h-[min(22rem,var(--radix-popover-content-available-height,22rem))]",
        )}
      >
        {/* h-auto overrides Command’s default h-full so height follows the popover cap instead of growing unbounded. */}
        <Command className="h-auto min-h-0 flex-1 flex-col overflow-hidden">
          <CommandInput
            placeholder={searchPlaceholder}
            value={searchValue}
            onValueChange={setSearchValue}
          />
          <CommandList
            ref={commandListRef}
            className="max-h-full min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-py-1 [overflow-anchor:none]"
          >
            <CommandEmpty>{emptyLabel}</CommandEmpty>
            <CommandGroup>
              {showCreateAction ? (
                <CommandItem
                  value={`__create_option__ ${trimmedSearchValue}`}
                  onSelect={() => {
                    onCreateOption?.(trimmedSearchValue);
                    setOpen(false);
                  }}
                >
                  {createOptionLabel(trimmedSearchValue)}
                </CommandItem>
              ) : null}

              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={getCommandItemValue(option)}
                  className={renderLabel ? "items-start" : undefined}
                  onSelect={() => {
                    onValueChange(option.value);
                    setOpen(false);
                  }}
                >
                  {renderIcon ? (
                    <span className={cn("shrink-0", renderLabel && "mt-0.5")}>
                      {renderIcon(option)}
                    </span>
                  ) : null}
                  <span
                    className={cn(
                      renderLabel ? "min-w-0 flex-1 text-left" : "min-w-0 flex-1 truncate",
                    )}
                  >
                    {renderLabel?.(option) ?? (
                      <DefaultSearchableSelectLabel option={option} />
                    )}
                  </span>
                  {/* Match SelectItem: selected tick on the right. */}
                  <Check
                    className={cn(
                      "h-4 w-4 shrink-0",
                      renderLabel ? "mt-0.5" : undefined,
                      option.value === value ? "opacity-100" : "opacity-0",
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
