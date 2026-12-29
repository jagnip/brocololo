import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const navigationMenuMeta = {
  component: "NavigationMenu",
  source: "components/ui/navigation-menu.tsx",
  exports: ["NavigationMenu", "NavigationMenuList", "NavigationMenuItem", "NavigationMenuContent", "NavigationMenuTrigger", "NavigationMenuLink", "NavigationMenuIndicator", "NavigationMenuViewport"],
  aliases: ["NavigationMenu", "NavigationMenuList", "NavigationMenuItem", "NavigationMenuContent", "NavigationMenuTrigger", "NavigationMenuLink", "NavigationMenuIndicator", "NavigationMenuViewport"],
  nonComponentExports: ["navigationMenuTriggerStyle"],
  variants: { "NavigationMenu.viewport": ["true", "false"] },
  status: "unresolved",
  unresolved: ["No product caller found. Retain the module API; product selection guidance is unresolved and must not be enforced. The example is an internal usage, not a recommended standalone menu."],
  whenToUse: ["Existing Radix navigation menu API is available; use AppSidebar/AppTabBar for the current app navigation."],
  whenNotToUse: [],
  example: "{viewport && <NavigationMenuViewport />}",
  exampleSource: "components/ui/navigation-menu.tsx",
  exampleKind: "implementation",
  ...layoutOnly,
} satisfies ComponentMeta;
