import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const drawerMeta = {
  component: "Drawer",
  source: "components/ui/drawer.tsx",
  exports: ["Drawer", "DrawerPortal", "DrawerOverlay", "DrawerTrigger", "DrawerClose", "DrawerContent", "DrawerHeader", "DrawerFooter", "DrawerTitle", "DrawerDescription"],
  aliases: ["Drawer", "DrawerPortal", "DrawerOverlay", "DrawerTrigger", "DrawerClose", "DrawerContent", "DrawerHeader", "DrawerFooter", "DrawerTitle", "DrawerDescription", "swipe-dismiss overflow"],
  variants: { "Drawer.direction": ["top", "bottom", "left", "right"] },
  status: "documented",
  whenToUse: ["Existing Vaul drawer compositions; TopbarOverflowMenu owns the mobile overflow behavior and deferred action after close."],
  whenNotToUse: [],
  example: '<DrawerDescription className="sr-only">{config.ariaLabel}</DrawerDescription>',
  exampleSource: "components/topbar-overflow-menu.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  exceptions: [{
    source: "components/task-panel.tsx",
    exports: ["DrawerContent", "DrawerHeader", "DrawerFooter", "DrawerTitle"],
    reason: "TaskPanel owns its specified mobile geometry, separator and title treatment.",
    allowedClasses: ["^data-\\[vaul-drawer-direction=bottom\\]:max-h-none$", "^border-[bt]$", "^border-border$", "^(?:px|pt|pb|p)-(?:sheet|1|3)$", "^text-left$", "^group-data-\\[vaul-drawer-direction=bottom\\]/drawer-content:text-left$", "^truncate$", "^type-title$", "^text-foreground$"],
    allowedStyles: [],
  }],
  unresolved: ["Preserve TopbarOverflowMenu's handle/header styling as an existing product composition; a general caller surface/typography exception is not approved.", "Cross-feature editor choice between Drawer, Sheet and Dialog remains unresolved, not enforced."],
} satisfies ComponentMeta;
