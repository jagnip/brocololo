import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const checkboxMeta = {
  component: "Checkbox",
  source: "components/ui/checkbox.tsx",
  exports: ["Checkbox", "CheckboxWithLabel"],
  aliases: ["Checkbox", "CheckboxWithLabel", "checklist control"],
  status: "documented",
  whenToUse: ["Existing completion and selection controls; native label wrapping Checkbox is valid and required for ordinary checkbox rows.", "Preserve indeterminate planner checklist state; selected checkbox-row text changes color, not weight."],
  whenNotToUse: [{ when: "Using an eyebrow Label for an ordinary checkbox row", why: "Checkbox rows use clickable native labels rather than field-label typography.", instead: "Wrap Checkbox and body text in a native label or reuse SettingGridCheckbox." }],
  example: '<Checkbox\n        checked={checked}\n        disabled={disabled}\n        onCheckedChange={(next) => onCheckedChange(next === true)}\n        {...props}\n      />',
  exampleSource: "components/ui/setting-grid-field.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  unresolved: ["CheckboxWithLabel is an existing chip-style implementation using Label internally; do not classify its internals as a caller violation or generalize it to ordinary rows."],
} satisfies ComponentMeta;
