import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const fieldMeta = {
  component: "FieldGroup",
  source: "components/ui/field.tsx",
  exports: ["Label", "FieldGroup", "FieldError", "FormDescription"],
  aliases: ["Label", "FieldGroup", "FieldError", "FormDescription", "React Aria field label", "AriaLabel", "AriaFormDescription"],
  nonComponentExports: ["labelVariants", "fieldGroupVariants"],
  variants: { "FieldGroup.variant": ["default", "hero", "ghost"] },
  status: "documented",
  whenToUse: ["React Aria field groups, associated labels, descriptions and errors; these Label/FormDescription exports are distinct from ui/label and ui/form.", "variant=\"hero\" only for a single-field hero form with the submit Button inside the shell (landing page access request)."],
  whenNotToUse: [{ when: "Overriding a field label's size, case or color", why: "Field labels use the shared eyebrow and invalid-state contract.", instead: "Keep the label preset and use existing validation state." }],
  example: "<FieldGroup>",
  exampleSource: "components/search.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;
