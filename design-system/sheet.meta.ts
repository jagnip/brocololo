import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const sheetMeta = {
  component: "Sheet",
  source: "components/ui/sheet.tsx",
  exports: ["Sheet", "SheetTrigger", "SheetClose", "SheetContent", "SheetHeader", "SheetFooter", "SheetTitle", "SheetDescription"],
  aliases: ["Sheet", "SheetTrigger", "SheetClose", "SheetContent", "SheetHeader", "SheetFooter", "SheetTitle", "SheetDescription", "edge editor"],
  variants: { "SheetContent.side": ["top", "right", "bottom", "left"], "SheetContent.showCloseButton": ["true", "false"] },
  status: "documented",
  whenToUse: ["Existing edge-mounted editor/sidebar compositions with title, close control and primitive-owned focus handling; preserve the log mobile editor."],
  whenNotToUse: [],
  example: '<SheetTitle>Sidebar</SheetTitle>',
  exampleSource: "components/ui/sidebar.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  exceptions: [{
    source: "components/task-panel.tsx",
    exports: ["SheetContent", "SheetHeader", "SheetFooter", "SheetTitle", "SheetDescription"],
    reason: "TaskPanel owns its specified desktop width, separators and typography.",
    allowedClasses: ["^sm:max-w-md$", "^border-[bt]$", "^border-border$", "^p-sheet$", "^truncate$", "^type-(?:h2|caption)$", "^text-(?:foreground|muted-foreground)$"],
    allowedStyles: [],
  }],
  unresolved: ["General editor taxonomy across Sheet/Dialog/Drawer remains unresolved. Existing Sidebar-internal restyling is exempt, not a caller-wide surface allowance."],
} satisfies ComponentMeta;
