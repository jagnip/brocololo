import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const inputMeta = {
  component: "Input",
  source: "components/ui/input.tsx",
  exports: ["Input"],
  aliases: ["Input", "native text field"],
  nonComponentExports: ["inputVariants"],
  variants: { "Input.size": ["default", "sm"] },
  status: "documented",
  whenToUse: ["Native text/number fields with Label or FormLabel; htmlSize preserves native numeric size while size selects the visual API.", "Keep numeric nutrition values tabular and typed values in foreground; placeholders give examples, not repeated labels."],
  whenNotToUse: [{ when: "Local typography or palette overrides", why: "Form controls own value, placeholder, disabled and error styling.", instead: "Use size, field composition and existing numeric wrappers." }],
  example: "<Input {...field} />",
  exampleSource: "components/catalog/shopping-item-form.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  allowedClasses: [...layoutOnly.allowedClasses, "^tabular-nums$"],
  exceptions: [{ source: "components/recipes/editable-calories-field.tsx", exports: ["Input"], reason: "The active calorie target uses the primary border.", allowedClasses: ["^border-primary$"], allowedStyles: [] }],
} satisfies ComponentMeta;
