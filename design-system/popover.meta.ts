import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const popoverMeta = {
  component: "Popover",
  source: "components/ui/popover.tsx",
  exports: ["Popover", "PopoverTrigger", "PopoverContent", "PopoverAnchor", "PopoverHeader", "PopoverTitle", "PopoverDescription"],
  aliases: ["Popover", "PopoverTrigger", "PopoverContent", "PopoverAnchor", "PopoverHeader", "PopoverTitle", "PopoverDescription", "anchored panel"],
  status: "documented",
  whenToUse: ["Existing anchored panels, date grids and searchable select composition with primitive-owned focus/portal behavior."],
  whenNotToUse: [],
  example: '<PopoverContent className="w-auto p-2" align="start">',
  exampleSource: "components/ui/date-picker-rac.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  unresolved: ["Content padding/scrolling varies in existing complete picker compositions; primitive internals are exempt, not evidence for a universal caller restyle allowance."],
} satisfies ComponentMeta;
