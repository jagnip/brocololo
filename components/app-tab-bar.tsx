"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, CookingPot, Ellipsis, NotebookPen, ShoppingCart, type LucideIcon } from "lucide-react";
import { APP_TABS, readTabUrl, rememberTabUrl, resolveAppTab, type AppTabId } from "@/lib/navigation/app-tabs";

const TAB_ICONS: Record<AppTabId, LucideIcon> = {
  plan: CalendarDays,
  log: NotebookPen,
  groceries: ShoppingCart,
  recipes: CookingPot,
  more: Ellipsis,
};

/**
 * Mobile bottom navigation (below `md`). Each tab remembers the last screen visited inside it;
 * tapping the active tab returns to its root.
 */
export function AppTabBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const routeTab = resolveAppTab(pathname);
  // Optimistic selection: the tapped tab lights up at once instead of after the next page's data
  // loads. It's keyed to the pathname it was tapped on, so it drops away once the route changes.
  const [pendingTab, setPendingTab] = useState<{ id: AppTabId; from: string } | null>(null);
  const activeTab = pendingTab?.from === pathname ? pendingTab.id : routeTab;

  useEffect(() => {
    if (!routeTab) return;
    const query = searchParams.toString();
    rememberTabUrl(routeTab, query ? `${pathname}?${query}` : pathname);
  }, [routeTab, pathname, searchParams]);

  // Prefetch where each tab will go, so its loading skeleton shows without a server round trip.
  useEffect(() => {
    for (const tab of APP_TABS) router.prefetch(tab.id === "more" ? tab.rootHref : (readTabUrl(tab.id) ?? tab.rootHref));
  }, [router, pathname]);

  return (
    <nav
      aria-label="Main"
      className="shrink-0 border-t border-border bg-sidebar pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="flex gap-tight p-tight">
        {APP_TABS.map((tab) => {
          const Icon = TAB_ICONS[tab.id];
          const isActive = tab.id === activeTab;
          const isCurrentRoute = tab.id === routeTab;
          return (
            <li key={tab.id} className="flex-1">
              <Link
                href={tab.rootHref}
                aria-current={isActive ? "page" : undefined}
                data-active={isActive || undefined}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                  setPendingTab({ id: tab.id, from: pathname });
                  // Active tab → its root; other tabs → where you left them.
                  const target = isCurrentRoute || tab.id === "more" ? tab.rootHref : (readTabUrl(tab.id) ?? tab.rootHref);
                  if (target === tab.rootHref) return;
                  event.preventDefault();
                  router.push(target);
                }}
                // Selected tab = the desktop sidebar's active item: rose-50 tile, rose-100 ring, rose-500 text.
                // No press animation: the tab bar is tapped dozens of times a day.
                className="flex h-14 select-none flex-col items-center justify-center gap-0.5 rounded-md text-muted-foreground outline-none [-webkit-tap-highlight-color:transparent] [touch-action:manipulation] focus-visible:ring-[3px] focus-visible:ring-ring/50 data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground data-active:shadow-sm data-active:ring-1 data-active:ring-sidebar-ring"
              >
                <Icon className="size-6" aria-hidden />
                <span className="type-caption font-medium">{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
