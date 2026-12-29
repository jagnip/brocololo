import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const multiselectMeta = {
  component: "MultipleSelector",
  source: "components/ui/multiselect.tsx",
  exports: ["MultipleSelector"],
  defaultExport: "MultipleSelector",
  aliases: ["MultipleSelector", "MultiSelect", "multiselect", "multiple choice"],
  nonComponentExports: ["Option", "MultipleSelectorRef", "useDebounce"],
  status: "documented",
  whenToUse: ["Existing multiple-choice chips with Option values, fixed/disabled entries, grouping and sync/async search APIs."],
  whenNotToUse: [],
  example: 'placeholder="Select categories"',
  exampleSource: "components/recipes/form/category-selector.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  unresolved: ["badgeClassName, commandProps and inputProps target nested contracts, not root layout permissions. Resolve each target before checking; existing chip styles are not blanket badge restyle permission.", "Existing icon-action accessibility and async search behavior are not certified by this metadata. No numeric selection cap is approved."],
} satisfies ComponentMeta;
