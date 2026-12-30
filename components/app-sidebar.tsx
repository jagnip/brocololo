"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CookingPot,
  UtensilsCrossed,
  ShoppingCart,
  Apple,
  Settings,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { SidebarUserMenu } from "@/components/sidebar-user-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { APP_NAME, ROUTES } from "@/lib/constants";

export function AppSidebar() {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  const closeMobileSidebar = () => {
    if (!isMobile) return;
    setOpenMobile(false);
  };

  const isRecipes = pathname.startsWith(ROUTES.recipes);
  const isCatalog = pathname.startsWith(ROUTES.catalog) || pathname.startsWith(ROUTES.ingredients);
  const isPlanAll = pathname === ROUTES.planAll;
  const isStorage = pathname.startsWith(ROUTES.storage);
  // One highlighted item at a time: a parent is active on its own pages, a sub-item on its page.
  const isPlan = pathname.startsWith(ROUTES.plan) || isStorage;
  const isPlanCurrent = isPlan && !isPlanAll && !isStorage;
  const isLog = pathname.startsWith(ROUTES.log);
  const isGroceriesPast = pathname === ROUTES.groceriesPast;
  const isSavedLists = pathname === ROUTES.savedLists || pathname.startsWith(`${ROUTES.savedLists}/`);
  const isGroceries = pathname.startsWith(ROUTES.groceries) || isSavedLists;
  const isGroceriesCurrent = isGroceries && !isGroceriesPast && !isSavedLists;
  const isSettings = pathname.startsWith(ROUTES.settings);

  return (
    <Sidebar collapsible="icon" className="border-sidebar-border">
      <SidebarHeader className="gap-4 p-4 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:gap-2 group-data-[collapsible=icon]:p-2">
        {/* NomNom-style logo block from mockup sidebar header */}
        <Link
          href={ROUTES.recipes}
          className="flex items-center gap-3 group-data-[collapsible=icon]:justify-center"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-rose-lg group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:shadow-xs">
            <CookingPot className="size-5 group-data-[collapsible=icon]:size-4" />
          </div>
          <span className="type-h2 whitespace-nowrap text-card-foreground tracking-tight group-data-[collapsible=icon]:hidden">
            {APP_NAME}
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent className="group-data-[collapsible=icon]:items-center">
        <SidebarGroup className="p-4 pt-0 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:p-2">
          <nav aria-label="Main">
            <SidebarMenu className="gap-1.5 group-data-[collapsible=icon]:items-center">
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isPlanCurrent} tooltip="Meal plan">
                  <Link href={ROUTES.planCurrent} onClick={closeMobileSidebar} aria-current={isPlanCurrent ? "page" : undefined}>
                    <UtensilsCrossed />
                    <span>Meal plan</span>
                  </Link>
                </SidebarMenuButton>
                <SidebarMenuSub className="mt-0.5">
                  <SubLink href={ROUTES.planAll} isActive={isPlanAll} onClick={closeMobileSidebar}>All plans</SubLink>
                  <SubLink href={ROUTES.storage} isActive={isStorage} onClick={closeMobileSidebar}>Rolling meals</SubLink>
                </SidebarMenuSub>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isLog} tooltip="Log">
                  <Link href={ROUTES.log} onClick={closeMobileSidebar} aria-current={isLog ? "page" : undefined}>
                    <NotebookPen />
                    <span>Log</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isGroceriesCurrent} tooltip="Groceries">
                  <Link href={ROUTES.groceriesCurrent} onClick={closeMobileSidebar} aria-current={isGroceriesCurrent ? "page" : undefined}>
                    <ShoppingCart />
                    <span>Groceries</span>
                  </Link>
                </SidebarMenuButton>
                <SidebarMenuSub className="mt-0.5">
                  <SubLink href={ROUTES.groceriesPast} isActive={isGroceriesPast} onClick={closeMobileSidebar}>Past lists</SubLink>
                  <SubLink href={ROUTES.savedLists} isActive={isSavedLists} onClick={closeMobileSidebar}>Saved lists</SubLink>
                </SidebarMenuSub>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isRecipes} tooltip="My recipes">
                  <Link href={ROUTES.recipes} onClick={closeMobileSidebar} aria-current={isRecipes ? "page" : undefined}>
                    <CookingPot />
                    <span>My recipes</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>

            <SidebarSeparator className="my-3 group-data-[collapsible=icon]:mx-0" />

            <SidebarMenu className="gap-1.5 group-data-[collapsible=icon]:items-center">
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isCatalog} tooltip="Catalog">
                  <Link href={ROUTES.catalog} onClick={closeMobileSidebar} aria-current={isCatalog ? "page" : undefined}>
                    <Apple />
                    <span>Catalog</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={isSettings} tooltip="Settings">
                  <Link href={ROUTES.settings} onClick={closeMobileSidebar} aria-current={isSettings ? "page" : undefined}>
                    <Settings />
                    <span>Settings</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </nav>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:p-2">
        <SidebarUserMenu />
        <SidebarBrandRow />
      </SidebarFooter>
    </Sidebar>
  );
}

function SubLink({
  href,
  isActive,
  onClick,
  children,
}: {
  href: string;
  isActive: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton asChild isActive={isActive} className="h-8">
        <Link href={href} onClick={onClick} aria-current={isActive ? "page" : undefined}>
          <span>{children}</span>
        </Link>
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  );
}

/**
 * Bottom row of the desktop sidebar: the wordmark on the left and the collapse toggle on the right
 * (⌘B also toggles). Collapsed, only the toggle remains. The mobile sheet closes on its own, so it has no row.
 */
function SidebarBrandRow() {
  const { state, toggleSidebar, isMobile } = useSidebar();
  if (isMobile) return null;
  const collapsed = state === "collapsed";
  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <div className="flex items-center justify-between gap-2 border-t border-sidebar-border pt-3 pl-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:pl-0">
      <span className="truncate font-display type-h3 tracking-tight text-muted-foreground group-data-[collapsible=icon]:hidden">
        {APP_NAME}
      </span>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={label}
            aria-keyshortcuts="Meta+B Control+B"
            onClick={toggleSidebar}
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <Icon />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="right">{label} · ⌘B</TooltipContent>
      </Tooltip>
    </div>
  );
}
