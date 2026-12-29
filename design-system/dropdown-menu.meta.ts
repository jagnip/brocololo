import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const dropdownMenuMeta = {
  component: "DropdownMenu",
  source: "components/ui/dropdown-menu.tsx",
  exports: ["DropdownMenu", "DropdownMenuPortal", "DropdownMenuTrigger", "DropdownMenuContent", "DropdownMenuGroup", "DropdownMenuLabel", "DropdownMenuItem", "DropdownMenuCheckboxItem", "DropdownMenuRadioGroup", "DropdownMenuRadioItem", "DropdownMenuSeparator", "DropdownMenuShortcut", "DropdownMenuSub", "DropdownMenuSubTrigger", "DropdownMenuSubContent"],
  aliases: ["DropdownMenu", "DropdownMenuPortal", "DropdownMenuTrigger", "DropdownMenuContent", "DropdownMenuGroup", "DropdownMenuLabel", "DropdownMenuItem", "DropdownMenuCheckboxItem", "DropdownMenuRadioGroup", "DropdownMenuRadioItem", "DropdownMenuSeparator", "DropdownMenuShortcut", "DropdownMenuSub", "DropdownMenuSubTrigger", "DropdownMenuSubContent", "action menu"],
  variants: { "DropdownMenuItem.variant": ["default", "destructive"], "DropdownMenuItem.inset": ["true", "false"], "DropdownMenuLabel.inset": ["true", "false"], "DropdownMenuSubTrigger.inset": ["true", "false"] },
  status: "documented",
  whenToUse: ["Existing action menus with composed triggers; destructive item styling uses the variant API. Reuse TopbarOverflowMenu for page overflow."],
  whenNotToUse: [],
  example: '<DropdownMenuContent align="end">',
  exampleSource: "components/topbar-overflow-menu.tsx",
  exampleKind: "usage",
  ...layoutOnly,
} satisfies ComponentMeta;
