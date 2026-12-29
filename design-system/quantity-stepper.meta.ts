import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const quantityStepperMeta = {
  component: "QuantityStepper",
  source: "components/ui/quantity-stepper.tsx",
  exports: ["QuantityStepper"],
  aliases: ["QuantityStepper", "portion stepper", "quantity control"],
  variants: { "QuantityStepper.editable": ["true", "false"] },
  status: "documented",
  whenToUse: ["Existing portion/quantity controls with editable or display mode, caller-supplied min/max/step and accessible names; null supports transient empty input."],
  whenNotToUse: [],
  example: '<QuantityStepper\n          value={count}\n          onValueChange={(next) => {\n            if (next != null) {\n              onCountChange(next);\n            }\n          }}\n          min={1}\n          max={99}\n          editable={false}\n          ariaLabel={`Number of meals for combination ${rowIndex + 1}`}\n          decreaseLabel={`Decrease meals for combination ${rowIndex + 1}`}\n          increaseLabel={`Increase meals for combination ${rowIndex + 1}`}\n        />',
  exampleSource: "components/recipes/recipe-page/meal-combination-row.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  unresolved: ["Numeric bounds are domain inputs, not design-system limits. No global quantity cap is approved."],
} satisfies ComponentMeta;
