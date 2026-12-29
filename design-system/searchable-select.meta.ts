import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const searchableSelectMeta = {
  component: "SearchableSelect",
  source: "components/ui/searchable-select.tsx",
  exports: ["SearchableSelect"],
  aliases: ["SearchableSelect", "combobox", "searchable choice"],
  nonComponentExports: ["SearchableSelectOption", "getSelectedOption", "getCommandItemValue", "shouldShowClearAction", "shouldShowInlineClearButton", "shouldRenderSearchableSelectIcon", "shouldShowCreateOption"],
  variants: { "SearchableSelect.size": ["default", "sm"], "SearchableSelect.readOnly": ["true", "false"], "SearchableSelect.allowClear": ["true", "false"] },
  status: "documented",
  whenToUse: ["Existing searchable single-choice selection with search/empty labels, optional creation, custom labels/icons and linked selected options. Use renderTriggerLabel for compact trigger text."],
  whenNotToUse: [],
  example: '<SearchableSelect\n                      className="w-full"\n                      options={categoryOptions}\n                      value={field.value || null}\n                      onValueChange={(next) => field.onChange(next ?? "")}\n                      placeholder="Select category"\n                      searchPlaceholder="Search categories"\n                      emptyLabel="No category found"\n                      disabled={readOnly || isSubmitting}\n                    />',
  exampleSource: "components/catalog/shopping-item-form.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  unresolved: ["Inline clear keyboard behavior needs review; do not treat metadata as accessibility certification or invent a replacement interaction."],
} satisfies ComponentMeta;
