import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const collapsibleMeta = {
  component: "Collapsible",
  source: "components/ui/collapsible.tsx",
  exports: ["Collapsible", "CollapsibleTrigger", "CollapsibleContent"],
  aliases: ["Collapsible", "CollapsibleTrigger", "CollapsibleContent", "disclosure"],
  status: "documented",
  whenToUse: ["Existing inline disclosure with controlled open state and a composed trigger."],
  whenNotToUse: [],
  example: '<CollapsibleContent className="px-4 pb-4 pt-4">{panel}</CollapsibleContent>',
  exampleSource: "components/groceries/library/groceries-edit-library-shell.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  unresolved: ["The existing library shell supplies a surface and content padding. This observed usage is not blanket permission to restyle all disclosure callers; surface/spacing policy remains unenforced pending review."],
} satisfies ComponentMeta;
