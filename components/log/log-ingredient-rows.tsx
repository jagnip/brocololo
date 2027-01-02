"use client";

import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SearchableSelect,
  type SearchableSelectOption,
} from "@/components/ui/searchable-select";
import { SearchableSelectWithAction } from "@/components/ui/searchable-select-with-action";
import {
  buildIngredientSearchSourceMap,
  ingredientsToSearchableSelectOptions,
  renderIngredientSearchDropdownLabel,
  renderIngredientSearchIcon,
  renderIngredientSearchTriggerLabel,
} from "@/components/ingredients/ingredient-searchable-select-labels";
import { getDefaultUnitIdForIngredient } from "@/lib/ingredients/default-unit";
import { getUnitDisplayName } from "@/lib/recipes/helpers";

export type LogIngredientOption = {
  id: string;
  logOnly?: boolean;
  name: string;
  brand: string | null;
  descriptor?: string | null;
  /** Icon filename; shown beside the name in ingredient selectors. */
  icon?: string | null;
  /** Used by ingredient SearchableSelect dropdown (category · descriptor · brand). */
  category?: { name: string } | null;
  defaultUnitId: string | null;
  calories: number;
  proteins: number;
  fats: number;
  carbs: number;
  unitConversions: Array<{
    unitId: string;
    gramsPerUnit: number;
    unitName: string;
    unitNamePlural: string | null;
  }>;
};

export type EditableIngredientRow = {
  ingredientId: string | null;
  unitId: string | null;
  amount: number | null;
};

export type LogIngredientEditorRow = EditableIngredientRow & { key: string };

export type LogIngredientRowField = "ingredient" | "unit" | "amount";
/** What is wrong with a row: the fields to outline, and one message naming all of it. */
export type LogIngredientRowError = { fields: LogIngredientRowField[]; message: string };

export function getLogIngredientRowError(row: EditableIngredientRow): LogIngredientRowError | null {
  const amountMissing = row.amount == null || row.amount <= 0;
  if (!row.ingredientId) {
    return amountMissing
      ? { fields: ["ingredient", "amount"], message: "Select an ingredient and an amount" }
      : { fields: ["ingredient"], message: "Select an ingredient" };
  }
  if (!row.unitId) {
    return amountMissing
      ? { fields: ["unit", "amount"], message: "Select a unit and an amount" }
      : { fields: ["unit"], message: "Select a unit" };
  }
  return amountMissing ? { fields: ["amount"], message: "Enter an amount greater than 0" } : null;
}

/** Shows at most two decimals while the field is idle, so 66.666666 doesn't overflow; the stored value is untouched. */
function roundedAmount(amount: number | null) {
  if (amount == null) return "";
  // A small positive amount must never read as 0, which is what rounding would show.
  return amount > 0 && amount < 0.01 ? amount : Math.round(amount * 100) / 100;
}

type LogIngredientRowsProps = {
  rows: LogIngredientEditorRow[];
  ingredientOptions: LogIngredientOption[];
  disabled?: boolean;
  /** First problem with a row, shown under it (after a failed save attempt). */
  rowError?: (row: LogIngredientEditorRow) => LogIngredientRowError | null;
  onChange: (rows: LogIngredientEditorRow[]) => void;
  /** Adds `Create "X"` to the ingredient search; the parent creates it and assigns it to the row. */
  onCreateIngredient?: (rowKey: string, typedName: string) => void;
  /** Adds the recipe editor's pencil action next to the ingredient select. */
  onEditIngredient?: (ingredientId: string) => void;
  /** Which selected ingredients the pencil may edit (all when omitted). */
  canEditIngredient?: (ingredientId: string) => boolean;
  /** Options kept for display on rows that already use them, but never offered in search. */
  searchExcludedIds?: ReadonlySet<string>;
  /** Opens this row's ingredient search (once per change), e.g. for a row the user just added. */
  autoOpenRowKey?: string | null;
};

/** Scrolls the nearest scrolling ancestor so `element` sits mid-view; `scrollIntoView` is unreliable in iOS sheets. */
function scrollIntoScroller(element: HTMLElement) {
  let scroller: HTMLElement | null = element.parentElement;
  while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) {
    scroller = scroller.parentElement;
  }
  if (!scroller) return;
  const box = scroller.getBoundingClientRect();
  const target = element.getBoundingClientRect();
  const top = scroller.scrollTop + (target.top - box.top) - (box.height - target.height) / 2;
  scroller.scrollTo({ top: Math.max(0, top), behavior: "auto" });
}

const AmountInput = forwardRef<
  HTMLInputElement,
  {
    amount: number | null;
    invalid: boolean;
    describedBy?: string;
    disabled: boolean;
    onAmountChange: (amount: number | null) => void;
  }
>(function AmountInput({ amount, invalid, describedBy, disabled, onAmountChange }, ref) {
  const [focused, setFocused] = useState(false);
  return (
    <Input
      ref={ref}
      type="number"
      inputMode="decimal"
      aria-label="Amount"
      aria-invalid={invalid ? true : undefined}
      aria-describedby={invalid ? describedBy : undefined}
      min={0}
      step="any"
      className="w-20 tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      value={focused ? (amount ?? "") : roundedAmount(amount)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onChange={(event) => onAmountChange(event.target.value === "" ? null : Number(event.target.value))}
      disabled={disabled}
    />
  );
});

export function LogIngredientRows({
  rows,
  ingredientOptions,
  disabled = false,
  rowError,
  onChange,
  onCreateIngredient,
  onEditIngredient,
  canEditIngredient,
  searchExcludedIds,
  autoOpenRowKey = null,
}: LogIngredientRowsProps) {
  const amountInputs = useRef(new Map<string, HTMLInputElement>());
  const [openRowKey, setOpenRowKey] = useState<string | null>(null);

  useEffect(() => {
    if (autoOpenRowKey) setOpenRowKey(autoOpenRowKey);
  }, [autoOpenRowKey]);
  const [localIngredientOptions, setLocalIngredientOptions] =
    useState(ingredientOptions);

  useEffect(() => {
    setLocalIngredientOptions(ingredientOptions);
  }, [ingredientOptions]);

  const ingredientById = useMemo(
    () =>
      new Map(
        localIngredientOptions.map((ingredient) => [ingredient.id, ingredient]),
      ),
    [localIngredientOptions],
  );

  const ingredientSelectSources = useMemo(
    () =>
      localIngredientOptions.map((ingredient) => ({
        id: ingredient.id,
        name: ingredient.name,
        brand: ingredient.brand,
        descriptor: ingredient.descriptor,
        icon: ingredient.icon,
        category: ingredient.category ?? null,
      })),
    [localIngredientOptions],
  );

  const ingredientByIdForSelect = useMemo(
    () => buildIngredientSearchSourceMap(ingredientSelectSources),
    [ingredientSelectSources],
  );

  const ingredientSelectOptions = useMemo(
    () => ingredientsToSearchableSelectOptions(ingredientSelectSources),
    [ingredientSelectSources],
  );

  const renderIngredientDropdownLabel = useCallback(
    (option: SearchableSelectOption) =>
      renderIngredientSearchDropdownLabel(option, ingredientByIdForSelect),
    [ingredientByIdForSelect],
  );

  const renderIngredientTriggerLabel = useCallback(
    (option: SearchableSelectOption) =>
      renderIngredientSearchTriggerLabel(option, ingredientByIdForSelect),
    [ingredientByIdForSelect],
  );

  return (
    <div className="space-y-item">
      {rows.map((row) => {
        const selectedIngredient = row.ingredientId
          ? ingredientById.get(row.ingredientId)
          : null;
        const availableUnits = selectedIngredient?.unitConversions ?? [];
        const error = rowError?.(row) ?? null;
        const errorId = `${row.key}-error`;
        const rowSelectOptions = searchExcludedIds
          ? ingredientSelectOptions.filter(
              (option) =>
                !searchExcludedIds.has(option.value) || option.value === row.ingredientId,
            )
          : ingredientSelectOptions;
        const selectProps = {
          className: "min-w-0 w-full font-normal",
          options: rowSelectOptions,
          renderLabel: renderIngredientDropdownLabel,
          renderTriggerLabel: renderIngredientTriggerLabel,
          renderIcon: renderIngredientSearchIcon,
          value: row.ingredientId,
          onValueChange: (nextValue: string | null) => {
            if (!nextValue) {
              onChange(
                rows.map((item) =>
                  item.key === row.key
                    ? {
                        ...item,
                        ingredientId: null,
                        unitId: null,
                        amount: null,
                      }
                    : item,
                ),
              );
              return;
            }

            const ingredient = ingredientById.get(nextValue);
            const defaultUnitId = ingredient
              ? getDefaultUnitIdForIngredient({
                  defaultUnitId: ingredient.defaultUnitId,
                  unitConversions: ingredient.unitConversions.map(
                    (conversion) => ({
                      unitId: conversion.unitId,
                      unit: { name: conversion.unitName },
                    }),
                  ),
                })
              : null;

            onChange(
              rows.map((item) =>
                item.key === row.key
                  ? {
                      ...item,
                      ingredientId: nextValue,
                      unitId: defaultUnitId,
                    }
                  : item,
              ),
            );
            const amountInput = amountInputs.current.get(row.key);
            amountInput?.focus({ preventScroll: true });
            if (amountInput) {
              // The keyboard resizes the visible area after focus, so centre the field now and again once it settles.
              requestAnimationFrame(() => scrollIntoScroller(amountInput));
              window.setTimeout(() => scrollIntoScroller(amountInput), 350);
            }
          },
          open: openRowKey === row.key,
          onOpenChange: (open: boolean) =>
            setOpenRowKey((current) => (open ? row.key : current === row.key ? null : current)),
          onCreateOption: onCreateIngredient
            ? (typedName: string) => onCreateIngredient(row.key, typedName)
            : undefined,
          placeholder: "Select ingredient…",
          searchPlaceholder: "Search ingredient…",
          emptyLabel: "No ingredient found",
          allowClear: true,
          clearLabel: "Clear ingredient",
          disabled,
          "aria-invalid": error?.fields.includes("ingredient") || undefined,
          "aria-describedby": error?.fields.includes("ingredient") ? errorId : undefined,
        };

        return (
          // Two lines: the ingredient gets the full width; amount and unit join on the line below.
          <div key={row.key} className="flex flex-col gap-item rounded-md border border-border bg-card p-nest">
            <div className="min-w-0">
              {onEditIngredient ? (
                <SearchableSelectWithAction
                  {...selectProps}
                  actionAriaLabel="Edit ingredient"
                  actionIcon={<Pencil className="h-4 w-4" />}
                  actionDisabled={
                    !row.ingredientId ||
                    (canEditIngredient ? !canEditIngredient(row.ingredientId) : false)
                  }
                  onActionClick={() => {
                    if (row.ingredientId) onEditIngredient(row.ingredientId);
                  }}
                />
              ) : (
                <SearchableSelect {...selectProps} />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-item">
              <ButtonGroup className="shrink-0">
                <AmountInput
                  ref={(input) => {
                    if (input) {
                      amountInputs.current.set(row.key, input);
                    } else {
                      amountInputs.current.delete(row.key);
                    }
                  }}
                  amount={row.amount}
                  invalid={error?.fields.includes("amount") ?? false}
                  describedBy={error ? errorId : undefined}
                  disabled={disabled}
                  onAmountChange={(amount) =>
                    onChange(rows.map((item) => (item.key === row.key ? { ...item, amount } : item)))
                  }
                />
                <Select
                  value={row.unitId ?? ""}
                  allowInlineClear={false}
                  onValueChange={(nextUnitId) => {
                    onChange(
                      rows.map((item) =>
                        item.key === row.key ? { ...item, unitId: nextUnitId } : item,
                      ),
                    );
                  }}
                  disabled={disabled || !selectedIngredient}
                >
                  <SelectTrigger
                    aria-label="Unit"
                    aria-invalid={error?.fields.includes("unit") || undefined}
                    aria-describedby={error?.fields.includes("unit") ? errorId : undefined}
                    className="w-28 min-w-0"
                  >
                    <SelectValue placeholder="Unit" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableUnits.map((unit) => (
                      <SelectItem key={unit.unitId} value={unit.unitId}>
                        {getUnitDisplayName({
                          amount: row.amount,
                          unitName: unit.unitName,
                          unitNamePlural: unit.unitNamePlural,
                        })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </ButtonGroup>

              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0"
                aria-label="Remove ingredient row"
                onClick={() => onChange(rows.filter((item) => item.key !== row.key))}
                disabled={disabled}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            {error ? (
              <p id={errorId} className="type-caption text-destructive">
                {error.message}
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
