"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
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

type LogIngredientRowsProps = {
  rows: LogIngredientEditorRow[];
  ingredientOptions: LogIngredientOption[];
  disabled?: boolean;
  /** First problem with a row, shown under it (after a failed save attempt). */
  rowError?: (row: LogIngredientEditorRow) => string | null;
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
    <div className="space-y-2">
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
          placeholder: "Select ingredient...",
          searchPlaceholder: "Search ingredient...",
          emptyLabel: "No ingredient found.",
          allowClear: true,
          clearLabel: "Clear ingredient",
          disabled,
        };

        return (
          <div
            key={row.key}
            // Mobile-only row framing mirrors recipe-page ingredient cards.
            className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 rounded-md border border-border p-2 sm:rounded-none sm:border-0 sm:p-0 sm:gap-2 sm:grid-cols-[minmax(0,1fr)_96px_128px_auto] lg:grid-cols-[minmax(0,32rem)_96px_128px_auto]"
          >
            <div className="min-w-0 col-span-3 sm:col-span-1">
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

            <Input
              ref={(input) => {
                if (input) {
                  amountInputs.current.set(row.key, input);
                } else {
                  amountInputs.current.delete(row.key);
                }
              }}
              type="number"
              aria-label="Amount"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              min={0}
              step="any"
              placeholder="0"
              className="w-full sm:w-24 sm:min-w-24 tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              value={row.amount == null ? "" : row.amount}
              onChange={(event) => {
                const amount =
                  event.target.value === "" ? null : Number(event.target.value);
                onChange(
                  rows.map((item) =>
                    item.key === row.key ? { ...item, amount } : item,
                  ),
                );
              }}
              disabled={disabled}
            />

            <div className="min-w-0">
              <Select
                value={row.unitId ?? ""}
                onValueChange={(nextUnitId) => {
                  onChange(
                    rows.map((item) =>
                      item.key === row.key
                        ? { ...item, unitId: nextUnitId }
                        : item,
                    ),
                  );
                }}
                disabled={disabled || !selectedIngredient}
              >
                <SelectTrigger className="min-w-0 w-full sm:w-32 sm:min-w-32">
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
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon"
              className="justify-self-start"
              aria-label="Remove ingredient row"
              onClick={() =>
                onChange(rows.filter((item) => item.key !== row.key))
              }
              disabled={disabled}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
            {error ? (
              <p id={errorId} className="type-caption col-span-full text-destructive">
                {error}
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
