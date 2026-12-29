import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const commandMeta = {
  component: "Command",
  source: "components/ui/command.tsx",
  exports: ["Command", "CommandDialog", "CommandInput", "CommandList", "CommandEmpty", "CommandGroup", "CommandItem", "CommandShortcut", "CommandSeparator"],
  aliases: ["Command", "CommandDialog", "CommandInput", "CommandList", "CommandEmpty", "CommandGroup", "CommandItem", "CommandShortcut", "CommandSeparator", "searchable command list"],
  status: "documented",
  whenToUse: ["Existing cmdk composition underlying searchable choice; prefer SearchableSelect or MultipleSelector for their complete selection behavior."],
  whenNotToUse: [],
  example: "<CommandEmpty>{emptyLabel}</CommandEmpty>",
  exampleSource: "components/ui/searchable-select.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;
