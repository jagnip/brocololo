"use client";

import { CircleAlert } from "lucide-react";
import { IngredientIcon } from "@/components/ingredient-icon";
import { Subheader } from "@/components/recipes/recipe-page/subheader";
import { useRecipePageIngredientsSectionData } from "@/components/context/recipe-page-context";
import { formatIngredientDescription } from "@/lib/ingredients/format";
import { formatShareAmount } from "@/lib/recipes/share-amount";
import type { CookingAggregatedLine } from "@/lib/recipes/resolve-cooking-display-lines";
import { cn } from "@/lib/utils";

type ShareIngredientRowData = {
  key: string;
  name: string;
  icon: string | null;
  description: string;
  amountText: string;
  note: string | null;
};

/** Read-only ingredient card: icon, name over description and brand, amount at the trailing edge. */
function ShareIngredientRow({ row }: { row: ShareIngredientRowData }) {
  return (
    <li className="overflow-hidden rounded-md border border-border bg-card">
      <div
        className={cn(
          "flex items-center gap-comfort px-comfort",
          row.description ? "min-h-14 py-comfort" : "min-h-12 py-1",
        )}
      >
        <span className="flex size-10 shrink-0 items-center justify-center">
          <IngredientIcon icon={row.icon} name={row.name} size={28} />
        </span>
        <span className="min-w-0 flex-1 space-y-0.5">
          <span className="block type-title wrap-anywhere">{row.name}</span>
          {row.description ? (
            <span className="block type-body text-muted-foreground wrap-anywhere">{row.description}</span>
          ) : null}
        </span>
        {row.amountText ? (
          <span className="ml-auto shrink-0 type-body font-medium text-foreground tabular-nums">
            {row.amountText}
          </span>
        ) : null}
      </div>
      {row.note ? (
        <div className="border-t border-border bg-muted px-comfort py-item">
          <p className="flex items-start gap-item type-body text-muted-foreground">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {row.note}
          </p>
        </div>
      ) : null}
    </li>
  );
}

/** Ingredients for the share page: the recipe page's grouping and amounts, without any editing. */
export function ShareRecipeIngredients() {
  const data = useRecipePageIngredientsSectionData();

  const toRow = (line: CookingAggregatedLine): ShareIngredientRowData | null => {
    const primary = data.effectiveRecipeIngredientById.get(line.primaryRecipeIngredientId);
    if (!primary) return null;

    const ingredient =
      data.ingredients.find((entry) => entry.id === line.ingredientId) ?? primary.ingredient;
    const unit =
      primary.unit?.id === line.unitId
        ? primary.unit
        : (ingredient.unitConversions.find((conversion) => conversion.unitId === line.unitId)?.unit ??
          primary.unit);

    return {
      key: line.key,
      name: ingredient.name,
      icon: ingredient.icon ?? null,
      description: formatIngredientDescription(ingredient.descriptor, ingredient.brand),
      amountText: formatShareAmount({
        amount: line.resolvedAmount,
        unitName: unit?.name,
        unitNamePlural: unit && "namePlural" in unit ? (unit.namePlural as string | null) : null,
      }),
      note: line.primaryAdditionalInfo?.trim() || null,
    };
  };

  const renderList = (lines: CookingAggregatedLine[]) => (
    <ul className="space-y-item">
      {lines.map((line) => {
        const row = toRow(line);
        return row ? <ShareIngredientRow key={row.key} row={row} /> : null;
      })}
    </ul>
  );

  return (
    <section aria-label="Ingredients">
      <Subheader className="mb-item">Ingredients</Subheader>
      {data.cookingAggregatedUngrouped.length > 0 ? (
        <div className="mb-item">{renderList(data.cookingAggregatedUngrouped)}</div>
      ) : null}
      {data.visibleGroupedIngredients.map((group) => {
        const lines = data.cookingAggregatedByGroupId.get(group.id) ?? [];
        if (lines.length === 0) return null;
        return (
          <div key={group.id} className="mb-item">
            <h4 className="mb-tight type-overline text-muted-foreground">{group.name}</h4>
            {renderList(lines)}
          </div>
        );
      })}
    </section>
  );
}
