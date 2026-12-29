import type { BreadcrumbsItem } from "@/components/ui/breadcrumbs";
import { ROUTES } from "@/lib/constants";

export type AppTabId = "plan" | "log" | "groceries" | "recipes" | "more";

export type AppTab = {
  id: AppTabId;
  /** Single-word label for the mobile tab bar. */
  label: string;
  /** Where the tab starts (re-tapping the active tab returns here). */
  rootHref: string;
};

export const APP_TABS: AppTab[] = [
  { id: "plan", label: "Plan", rootHref: ROUTES.planCurrent },
  { id: "log", label: "Log", rootHref: ROUTES.log },
  { id: "groceries", label: "Groceries", rootHref: ROUTES.groceriesCurrent },
  { id: "recipes", label: "Recipes", rootHref: ROUTES.recipes },
  { id: "more", label: "More", rootHref: ROUTES.more },
];

function matches(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** Which tab owns a pathname. Rolling meals belongs to Plan, Saved lists to Groceries, setup screens to More. */
export function resolveAppTab(pathname: string): AppTabId | null {
  if (matches(pathname, "/plan") || matches(pathname, ROUTES.storage)) return "plan";
  if (matches(pathname, ROUTES.log)) return "log";
  if (matches(pathname, ROUTES.groceries) || matches(pathname, ROUTES.savedLists)) return "groceries";
  if (matches(pathname, ROUTES.recipes)) return "recipes";
  if (
    matches(pathname, ROUTES.more) ||
    matches(pathname, ROUTES.catalog) ||
    matches(pathname, ROUTES.ingredients) ||
    matches(pathname, ROUTES.settings)
  ) {
    return "more";
  }
  return null;
}

export type MobileBack = { label: string; href: string };

/**
 * Mobile back target. An explicit `back` wins (`null` marks a tab root); otherwise the nearest
 * breadcrumb ancestor with a link. Hierarchical, not history-based, so it works in a standalone PWA
 * and after a deep link.
 */
export function resolveMobileBack(
  breadcrumbs: BreadcrumbsItem[] | undefined,
  back: MobileBack | null | undefined,
): MobileBack | null {
  if (back !== undefined) return back;
  if (!breadcrumbs || breadcrumbs.length < 2) return null;
  for (let i = breadcrumbs.length - 2; i >= 0; i -= 1) {
    const crumb = breadcrumbs[i];
    if (crumb.href) return { label: crumb.label, href: crumb.href };
  }
  return null;
}

/** Mobile header title: explicit title, else the breadcrumb leaf. */
export function resolveMobileTitle(
  breadcrumbs: BreadcrumbsItem[] | undefined,
  title: string | undefined,
): string | null {
  if (title) return title;
  return breadcrumbs?.at(-1)?.label ?? null;
}

const LAST_TAB_URL_KEY = "turniply:last-tab-url";

/** Remembers the last URL visited inside each tab, so switching tabs returns to where you were. */
export function rememberTabUrl(tab: AppTabId, url: string) {
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(LAST_TAB_URL_KEY) ?? "{}") as Partial<Record<AppTabId, string>>;
    stored[tab] = url;
    window.sessionStorage.setItem(LAST_TAB_URL_KEY, JSON.stringify(stored));
  } catch {
    // Storage can be unavailable (private mode quota); tabs then fall back to their roots.
  }
}

export function readTabUrl(tab: AppTabId): string | null {
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(LAST_TAB_URL_KEY) ?? "{}") as Partial<Record<AppTabId, string>>;
    return stored[tab] ?? null;
  } catch {
    return null;
  }
}
