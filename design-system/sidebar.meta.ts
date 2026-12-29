import { layoutOnly } from "./policy";
import type { ComponentMeta } from "./types";

export const sidebarMeta = {
  component: "Sidebar",
  source: "components/ui/sidebar.tsx",
  exports: ["Sidebar", "SidebarContent", "SidebarFooter", "SidebarGroup", "SidebarGroupAction", "SidebarGroupContent", "SidebarGroupLabel", "SidebarHeader", "SidebarInput", "SidebarInset", "SidebarMenu", "SidebarMenuAction", "SidebarMenuBadge", "SidebarMenuButton", "SidebarMenuItem", "SidebarMenuSkeleton", "SidebarMenuSub", "SidebarMenuSubButton", "SidebarMenuSubItem", "SidebarProvider", "SidebarRail", "SidebarSeparator", "SidebarTrigger"],
  aliases: ["Sidebar", "SidebarContent", "SidebarFooter", "SidebarGroup", "SidebarGroupAction", "SidebarGroupContent", "SidebarGroupLabel", "SidebarHeader", "SidebarInput", "SidebarInset", "SidebarMenu", "SidebarMenuAction", "SidebarMenuBadge", "SidebarMenuButton", "SidebarMenuItem", "SidebarMenuSkeleton", "SidebarMenuSub", "SidebarMenuSubButton", "SidebarMenuSubItem", "SidebarProvider", "SidebarRail", "SidebarSeparator", "SidebarTrigger", "desktop navigation"],
  nonComponentExports: ["useSidebar"],
  variants: {
    "Sidebar.variant": ["sidebar", "floating", "inset"],
    "Sidebar.side": ["left", "right"],
    "Sidebar.collapsible": ["offcanvas", "icon", "none"],
    "SidebarMenuButton.variant": ["default", "outline"],
    "SidebarMenuButton.size": ["default", "sm", "lg"],
    "SidebarMenuSubButton.size": ["sm", "md"],
    "SidebarMenuButton.asChild": ["true", "false"],
    "SidebarMenuSubButton.asChild": ["true", "false"],
    "SidebarMenuButton.isActive": ["true", "false"],
    "SidebarMenuSubButton.isActive": ["true", "false"],
    "SidebarMenuAction.showOnHover": ["true", "false"],
    "SidebarMenuSkeleton.showIcon": ["true", "false"],
  },
  status: "documented",
  whenToUse: ["Existing desktop app navigation through AppSidebar and its provider; preserve expanded/icon states, active destination and existing mobile shell instead of building a second navigation system."],
  whenNotToUse: [],
  example: '<SidebarMenuButton asChild isActive={isPlanCurrent} tooltip="Meal plan">\n                  <Link href={ROUTES.planCurrent} onClick={closeMobileSidebar} aria-current={isPlanCurrent ? "page" : undefined}>\n                    <UtensilsCrossed />\n                    <span>Meal plan</span>\n                  </Link>\n                </SidebarMenuButton>',
  exampleSource: "components/app-sidebar.tsx",
  exampleKind: "usage",
  ...layoutOnly,
  unresolved: ["Sidebar CSS custom-property overrides need explicit source-scoped approval; not a blanket allowedStyles escape hatch."],
} satisfies ComponentMeta;
