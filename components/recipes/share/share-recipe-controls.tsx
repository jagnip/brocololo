"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  NutritionPersonCard,
  NutritionPersonSummaryRow,
} from "@/components/recipes/nutrition-person-summary";
import {
  useRecipePageCookingForData,
  useRecipePageNutritionSectionData,
} from "@/components/context/recipe-page-context";

const MAX_PORTIONS = 40;

/** Portions live in the recipe page's cook session: the stand-in eater's meal count. */
function usePortions() {
  const { combinations, onCombinationCountChange } = useRecipePageCookingForData();
  return {
    portions: combinations[0]?.count ?? 1,
    setPortions: (next: number) => onCombinationCountChange(0, next),
  };
}

function useStandardPortionNutrition() {
  const { nutritionRows } = useRecipePageNutritionSectionData();
  return nutritionRows[0]?.nutrition ?? null;
}

export function PortionsStepper() {
  const { portions, setPortions } = usePortions();
  return (
    <QuantityStepper
      value={portions}
      onValueChange={(next) => {
        if (next != null) setPortions(next);
      }}
      min={1}
      max={MAX_PORTIONS}
      ariaLabel="Portions"
      decreaseLabel="Fewer portions"
      increaseLabel="More portions"
    />
  );
}

export function PortionsCard() {
  return (
    <NutritionPersonCard ariaLabel="Portions">
      <div className="flex flex-wrap items-center justify-between gap-item">
        <span className="type-title">Portions</span>
        <PortionsStepper />
      </div>
    </NutritionPersonCard>
  );
}

type NutritionBasis = "portion" | "total";

/** Nutrition of one standard portion, or of everything being cooked. */
export function StandardNutritionCard() {
  const { portions } = usePortions();
  const nutrition = useStandardPortionNutrition();
  const [basis, setBasis] = useState<NutritionBasis>("portion");
  if (!nutrition) return null;

  const multiplier = basis === "portion" ? 1 : portions;
  const show = (value: number) => Math.round(value * multiplier);

  return (
    <NutritionPersonCard ariaLabel="Nutrition">
      <div className="flex flex-wrap items-center justify-between gap-item">
        <span className="type-title">Nutrition</span>
        <SegmentedControl
          aria-label="Nutrition basis"
          value={basis}
          onChange={setBasis}
          options={[
            { value: "portion", label: "Per portion" },
            { value: "total", label: `All ${portions}` },
          ]}
        />
      </div>
      <NutritionPersonSummaryRow
        caloriesArea={<Badge variant="outline">{show(nutrition.calories)} kcal</Badge>}
        fat={show(nutrition.fat)}
        carbs={show(nutrition.carbs)}
        protein={show(nutrition.protein)}
      />
    </NutritionPersonCard>
  );
}

/** Phones: portions and per-portion nutrition stay reachable from anywhere on the page. */
export function PhoneSummaryBar() {
  const nutrition = useStandardPortionNutrition();
  return (
    <div
      role="group"
      aria-label="Portions and nutrition summary"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-center justify-between gap-item px-gutter py-comfort">
        <PortionsStepper />
        {nutrition ? (
          <div className="text-right">
            <p className="type-body font-medium tabular-nums">{Math.round(nutrition.calories)} kcal</p>
            <p className="type-caption text-muted-foreground tabular-nums">
              per portion · {Math.round(nutrition.fat)}g fat · {Math.round(nutrition.carbs)}g carbs ·{" "}
              {Math.round(nutrition.protein)}g protein
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
