"use client";

import { useMemo, useState, useTransition } from "react";
import { ArrowRightLeft, CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { setShoppingListItemPurchasedByShareAction } from "@/actions/shopping-list-share-actions";
import { setShoppingListItemPurchasedAction } from "@/actions/shopping-list-actions";
import { IngredientSupermarketLinkButton } from "@/components/groceries/ingredient-supermarket-link-button";
import { useReportSaving } from "@/components/context/topbar-context";
import { IngredientIcon } from "@/components/ingredient-icon";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { formatGroceryViewAmountLabel } from "@/lib/groceries/helpers";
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
        icon: string | null;
        supermarketUrl: string | null;
      } | null;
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
  useReportSaving(`grocery-item:${row.id}`, isPending);

  const ing = row.groceryIngredient?.ingredient;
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
        <div className="rounded-md border border-border bg-card transition-colors duration-200 hover:bg-muted/40">
          <div
            className={cn(
              "flex min-h-14 items-center justify-between gap-item p-nest",
              !isPending && "cursor-pointer",
            )}
            role="button"
            tabIndex={0}
            aria-label={`Toggle bought for ${row.displayLabel}`}
            aria-pressed={isPurchased}
            onClick={() => {
              if (isPending) return;
              onTogglePurchased(!isPurchased);
            }}
            onKeyDown={(event) => {
              if (isPending) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onTogglePurchased(!isPurchased);
              }
            }}
          >
            <div className="flex min-w-0 flex-1 items-start gap-item">
              <div className="shrink-0" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
                <Checkbox
                  checked={isPurchased}
                  onCheckedChange={(checked) => onTogglePurchased(checked === true)}
                  disabled={isPending}
                  aria-label={`Mark ${row.displayLabel} as bought`}
                />
              </div>
              <div className="shrink-0">
                <IngredientIcon icon={ing?.icon ?? null} name={row.displayLabel} size={28} />
              </div>
              <div className="min-w-0 space-y-1">
                {/* Supermarket link sits beside the name so shoppers can open the product while ordering. */}
                <div
                  className={cn(
                    "flex min-w-0 items-center gap-1",
                    showPurchasedStyle && "text-muted-foreground line-through",
                  )}
                >
                  <span
                    className={cn(
                      "min-w-0 truncate type-title",
                      showPurchasedStyle ? "text-muted-foreground" : "text-foreground",
                    )}
                  >
                    {row.displayLabel}
                  </span>
                  {ing?.supermarketUrl ? (
                    <span
                      className="inline-flex shrink-0"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <IngredientSupermarketLinkButton
                        href={ing.supermarketUrl}
                        ingredientLabel={row.displayLabel}
                      />
                    </span>
                  ) : null}
                </div>
                <div
                  className={cn(
                    "flex flex-wrap items-center gap-x-2 gap-y-1 type-body text-muted-foreground",
                    showPurchasedStyle && "line-through",
                  )}
                >
                  {amountLabel ? (
                    <span className="shrink-0">{amountLabel}</span>
                  ) : null}
                  {recipeNames.length > 0 ? (
                    <span
                      className="flex min-w-0 flex-wrap items-center gap-1.5"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {recipeNames.map((name) => (
                        <Badge
                          key={name}
                          variant="secondary"
                          className="max-w-full sm:max-w-48"
                          title={name}
                        >
                          <span className="min-w-0 truncate">{name}</span>
                        </Badge>
                      ))}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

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
