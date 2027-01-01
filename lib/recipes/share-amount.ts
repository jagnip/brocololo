import {
  formatIngredientAmount,
  getUnitDisplayName,
  isGramUnit,
} from "@/lib/recipes/helpers";

function isMillilitreUnit(unitName: string | null | undefined): boolean {
  const normalized = (unitName ?? "").trim().toLowerCase();
  return (
    normalized === "ml" ||
    normalized === "millilitre" ||
    normalized === "millilitres" ||
    normalized === "milliliter" ||
    normalized === "milliliters"
  );
}

/**
 * Amount text for a read-only ingredient row: whole numbers for grams and millilitres, at most
 * one decimal for everything else. A line without an amount ("to taste") shows its unit alone.
 */
export function formatShareAmount(input: {
  amount: number | null;
  unitName: string | null | undefined;
  unitNamePlural?: string | null;
}): string {
  if (input.amount == null) {
    return getUnitDisplayName({ amount: null, unitName: input.unitName });
  }

  const wholeNumberUnit = isGramUnit(input.unitName) || isMillilitreUnit(input.unitName);
  const amountText = wholeNumberUnit
    ? String(Math.round(input.amount))
    : formatIngredientAmount(input.amount, 1);
  // Pluralise from what the reader sees, so 0.96 → "1" stays singular.
  const unit = getUnitDisplayName({
    amount: Number(amountText),
    unitName: input.unitName,
    unitNamePlural: input.unitNamePlural,
  });

  return unit ? `${amountText} ${unit}` : amountText;
}
