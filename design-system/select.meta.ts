import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const selectMeta = {
  component: "Select",
  source: "components/ui/select.tsx",
  exports: ["Select", "SelectContent", "SelectGroup", "SelectItem", "SelectLabel", "SelectScrollDownButton", "SelectScrollUpButton", "SelectSeparator", "SelectTrigger", "SelectValue"],
  aliases: ["Select", "SelectContent", "SelectGroup", "SelectItem", "SelectLabel", "SelectScrollDownButton", "SelectScrollUpButton", "SelectSeparator", "SelectTrigger", "SelectValue", "fixed-option dropdown"],
  nonComponentExports: ["shouldShowSelectClearButton", "handleSelectInlineClear"],
  variants: { "Select.allowInlineClear": ["true", "false"], "SelectTrigger.size": ["default", "sm"], "SelectItem.indicatorPosition": ["left", "right"], "SelectContent.position": ["item-aligned", "popper"] },
  status: "documented",
  whenToUse: ["Existing single-choice dropdowns with trigger/value/content/items; allowInlineClear=false retains non-clearable person or plan selection."],
  whenNotToUse: [],
  example: '<SelectTrigger className="w-full">\n                        <SelectValue placeholder="Select unit" />\n                      </SelectTrigger>',
  exampleSource: "components/catalog/shopping-item-form.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  unresolved: ["Inline clear keyboard coverage is unresolved. Do not insert nested native buttons or infer a new clear interaction from this catalog."],
} satisfies ComponentMeta;
