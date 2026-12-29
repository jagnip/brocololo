import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const searchableSelectWithActionMeta = {
  component: "SearchableSelectWithAction",
  source: "components/ui/searchable-select-with-action.tsx",
  exports: ["SearchableSelectWithAction"],
  aliases: ["SearchableSelectWithAction", "ingredient selector with edit action"],
  variants: { "SearchableSelectWithAction.size": ["default", "sm"], "SearchableSelectWithAction.readOnly": ["true", "false"], "SearchableSelectWithAction.allowClear": ["true", "false"] },
  status: "documented",
  whenToUse: ["Existing fused selector/action shell; preserve actionAriaLabel, actionIcon, actionDisabled and onActionClick while forwarding the select API."],
  whenNotToUse: [],
  example: "<SearchableSelectWithAction {...ingredientSelectProps} />",
  exampleSource: "components/groceries/groceries-edit-quick-add-section.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;
