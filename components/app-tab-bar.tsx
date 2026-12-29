"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, CookingPot, Ellipsis, NotebookPen, ShoppingCart, type LucideIcon } from "lucide-react";
import { APP_TABS, readTabUrl, rememberTabUrl, resolveAppTab, type AppTabId } from "@/lib/navigation/app-tabs";
import { cn } from "@/lib/utils";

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
  const activeTab = resolveAppTab(pathname);

  useEffect(() => {
    if (!activeTab) return;
    const query = searchParams.toString();
    rememberTabUrl(activeTab, query ? `${pathname}?${query}` : pathname);
  }, [activeTab, pathname, searchParams]);

  return (
    <nav
      aria-label="Main"
      className="shrink-0 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="flex">
        {APP_TABS.map((tab) => {
          const Icon = TAB_ICONS[tab.id];
          const isActive = tab.id === activeTab;
          return (
            <li key={tab.id} className="flex-1">
              <Link
                href={tab.rootHref}
                aria-current={isActive ? "page" : undefined}
                data-active={isActive || undefined}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                  // Active tab → its root; other tabs → where you left them.
                  const target = isActive ? tab.rootHref : (readTabUrl(tab.id) ?? tab.rootHref);
                  if (target === tab.rootHref) return;
                  event.preventDefault();
                  router.push(target);
                }}
                className={cn(
                  "flex h-14 select-none flex-col items-center justify-center gap-0.5 outline-none transition-transform duration-150 ease-out [-webkit-tap-highlight-color:transparent] [touch-action:manipulation] focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.97]",
                  isActive ? "text-primary" : "text-muted-foreground",
                )}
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
