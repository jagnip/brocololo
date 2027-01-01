"use client";

import { useId, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRightLeft, CircleAlert, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { setShoppingListItemPurchasedByShareAction } from "@/actions/shopping-list-share-actions";
import { setShoppingListItemPurchasedAction } from "@/actions/shopping-list-actions";
import { useReportSaving } from "@/components/context/topbar-context";
import { IngredientIcon } from "@/components/ingredient-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { formatGroceryViewAmountLabel } from "@/lib/groceries/helpers";
import { formatIngredientDescription, getIngredientDisplayName } from "@/lib/ingredients/format";
import { cn } from "@/lib/utils";

type GroceriesPersistedItemRowProps = {
  row: {
    id: string;
    displayLabel: string;
    amount: number | null;
    purchased: boolean;
    additionalInfo: string | null;
    substitutionsAllowed: boolean;
    substitutionNote: string | null;
    unit: {
      name: string;
      namePlural: string | null;
    } | null;
    groceryIngredient: {
      ingredient: {
        name: string;
        descriptor: string | null;
        brand: string | null;
        icon: string | null;
        supermarketUrl: string | null;
      } | null;
    } | null;
    shoppingItem: {
      name: string;
      descriptor: string | null;
      brand: string | null;
    } | null;
    // Comma-joined recipe names from list generation; shown as secondary badges.
    recipeAttribution: string | null;
  };
  showCompleted: boolean;
  isAnimatingOut?: boolean;
  onPurchasedChange: (itemId: string, purchased: boolean) => void;
};

// Same split as groceries edit: attribution is stored as comma-joined names at generation time.
function parseRecipeNames(attribution: string | null): string[] {
  if (!attribution) return [];
  return attribution
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
}

export function GroceriesPersistedItemRow({
  row,
  shareToken,
  showCompleted,
  isAnimatingOut = false,
  onPurchasedChange,
}: GroceriesPersistedItemRowProps & { shareToken?: string }) {
  const [isPending, startTransition] = useTransition();
  const [isPurchased, setIsPurchased] = useState(row.purchased);
  const checkboxId = useId();
  useReportSaving(`grocery-item:${row.id}`, isPending);

  const ing = row.groceryIngredient?.ingredient;
  const source = ing ?? row.shoppingItem;
  const title = source && row.displayLabel === getIngredientDisplayName(source.name, source.brand, source.descriptor)
    ? source.name
    : row.displayLabel;
  const description = formatIngredientDescription(source?.descriptor, source?.brand);
  const supermarketUrl = ing?.supermarketUrl?.trim();
  const recipeNames = useMemo(
    () => parseRecipeNames(row.recipeAttribution),
    [row.recipeAttribution],
  );
  const hasMeta = Boolean(row.additionalInfo || row.substitutionNote);
  const showPurchasedStyle = isPurchased && showCompleted;

  const amountLabel = formatGroceryViewAmountLabel({
    amount: row.amount,
    unitName: row.unit?.name ?? null,
    unitNamePlural: row.unit?.namePlural ?? null,
  });

  const onTogglePurchased = (next: boolean) => {
    const previous = isPurchased;
    setIsPurchased(next);
    onPurchasedChange(row.id, next);
    startTransition(async () => {
      const result = shareToken
        ? await setShoppingListItemPurchasedByShareAction({
            token: shareToken,
            itemId: row.id,
            purchased: next,
          })
        : await setShoppingListItemPurchasedAction({
            itemId: row.id,
            purchased: next,
          });
      if (result.type === "error") {
        setIsPurchased(previous);
        onPurchasedChange(row.id, previous);
        toast.error(result.message);
      }
    });
  };

  return (
    // Grid row collapse (1fr → 0fr) animates height; max-h-0 cannot transition from auto.
    <li
      className={cn(
        "mb-item grid transition-[grid-template-rows,opacity,margin-bottom] duration-200 ease-out",
        isAnimatingOut
          ? "pointer-events-none mb-0 opacity-0 grid-rows-[0fr]"
          : "grid-rows-[1fr]",
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="group/row overflow-hidden rounded-md border border-border bg-card transition-colors duration-200 hover:bg-muted/40">
          <div className={cn("flex flex-wrap items-center gap-comfort px-comfort", description ? "min-h-14 py-comfort" : "min-h-12 py-1")}>
            <label htmlFor={checkboxId} className={cn("flex min-h-11 min-w-0 flex-1 basis-40 items-center gap-comfort", !isPending && "cursor-pointer")}>
              <span className="flex size-10 shrink-0 items-center justify-center">
                <IngredientIcon icon={ing?.icon ?? null} name={row.displayLabel} size={28} />
              </span>
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className={cn("block type-title wrap-anywhere", showPurchasedStyle ? "text-muted-foreground line-through" : "text-foreground")}>
                  {title}
                </span>
                {description ? <span className="block type-body text-muted-foreground wrap-anywhere">{description}</span> : null}
              </span>
            </label>
            <div className="ml-auto flex shrink-0 items-center gap-1">
              {supermarketUrl ? (
                <span className="inline-flex shrink-0 opacity-0 pointer-events-none group-hover/row:opacity-100 group-hover/row:pointer-events-auto group-focus-within/row:opacity-100 group-focus-within/row:pointer-events-auto pointer-coarse:opacity-100 pointer-coarse:pointer-events-auto">
                  <Button asChild variant="outline" size="icon-sm">
                    <Link href={supermarketUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${row.displayLabel} in supermarket`}><ExternalLink aria-hidden="true" /></Link>
                  </Button>
                </span>
              ) : null}
              <label className={cn("flex size-11 items-center justify-center", !isPending && "cursor-pointer")}>
                <Checkbox
                  id={checkboxId}
                  checked={isPurchased}
                  onCheckedChange={(checked) => onTogglePurchased(checked === true)}
                  disabled={isPending}
                  aria-label={`Mark ${row.displayLabel} as bought`}
                />
              </label>
            </div>
          </div>

          {amountLabel || recipeNames.length > 0 ? (
            <label htmlFor={checkboxId} className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border bg-muted px-comfort py-item type-body text-muted-foreground", !isPending && "cursor-pointer", showPurchasedStyle && "line-through")}>
              {amountLabel ? <span className="shrink-0">{amountLabel}</span> : null}
              {recipeNames.length > 0 ? (
                <span className="flex min-w-0 flex-wrap items-center gap-1.5" onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                }}>
                  {recipeNames.map((name) => (
                    <Badge key={name} variant="secondary" className="max-w-full sm:max-w-48" title={name}>
                      <span className="min-w-0 truncate">{name}</span>
                    </Badge>
                  ))}
                </span>
              ) : null}
            </label>
          ) : null}

          {hasMeta ? (
            <div className="space-y-1 border-t border-border bg-card px-nest py-2 type-body">
              {row.additionalInfo ? (
                <p
                  className={cn(
                    "flex items-start gap-2 text-muted-foreground",
                    showPurchasedStyle && "opacity-60",
                  )}
                >
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  {row.additionalInfo}
                </p>
              ) : null}
              {row.substitutionNote ? (
                <p
                  className={cn(
                    "flex items-start gap-2 text-muted-foreground",
                    showPurchasedStyle && "opacity-60",
                  )}
                >
                  <ArrowRightLeft className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  {row.substitutionNote}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </li>
  );
}
