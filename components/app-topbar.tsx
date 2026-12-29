"use client";

import Link from "next/link";
import { Suspense, useMemo } from "react";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useTopbar } from "@/components/context/topbar-context";
import { TopbarOverflowMenu } from "@/components/topbar-overflow-menu";
import { getMobilePrimaryAction, type TopbarConfig } from "@/components/context/topbar-context";
import { resolveMobileBack, resolveMobileTitle } from "@/lib/navigation/app-tabs";
import { cn } from "@/lib/utils";
import {
  Breadcrumbs,
  type BreadcrumbsItem,
} from "@/components/ui/breadcrumbs";
import { TopbarSaveStatus } from "@/components/topbar-save-status";

/** Routes where the shell expects a page to register top bar breadcrumbs (see TopbarConfig). */
function pathnameExpectsBreadcrumbs(pathname: string): boolean {
  if (pathname === "/recipes" || pathname.startsWith("/recipes/")) return true;
  if (pathname === "/catalog" || pathname.startsWith("/catalog/"))
    return true;
  if (pathname === "/ingredients" || pathname.startsWith("/ingredients/"))
    return true;
  if (pathname.startsWith("/plan")) return true;
  if (pathname.startsWith("/storage")) return true;
  if (pathname.startsWith("/log")) return true;
  if (pathname.startsWith("/groceries")) return true;
  if (pathname === "/settings" || pathname.startsWith("/settings/")) return true;
  if (pathname === "/more") return true;
  return false;
}

function BreadcrumbRowSkeleton() {
  return (
    <div className="flex min-w-0 items-center gap-2" aria-hidden>
      <Skeleton className="h-4 w-20 shrink-0 rounded-sm" />
      <Skeleton className="h-4 w-3 shrink-0 rounded-sm" />
      <Skeleton className="h-4 w-32 max-w-[40%] shrink rounded-sm" />
    </div>
  );
}

function TopbarBreadcrumbs({ items }: { items: BreadcrumbsItem[] }) {
  return <Breadcrumbs items={items} className="min-w-0" />;
}

export function AppTopbar() {
  const { config } = useTopbar();
  const pathname = usePathname();
  const isRecipeDetailRoute = /^\/recipes\/[^/]+$/.test(pathname);
  const isRecipesIndexRoute = pathname === "/recipes";
  const isRecipeCreateRoute = pathname === "/recipes/create";
  const isRecipeEditRoute = /^\/recipes\/[^/]+\/edit$/.test(pathname);
  const isIngredientsIndexRoute = pathname === "/ingredients";
  const isIngredientCreateRoute = pathname === "/ingredients/create";
  const isIngredientEditRoute = /^\/ingredients\/[^/]+\/edit$/.test(pathname);
  const isPlanDetailRoute = /^\/plan\/(?!current$)(?!create$)[^/]+$/.test(
    pathname,
  );
  const isPlanCreateRoute = pathname === "/plan/create";
  const isGroceriesPlanDetailRoute =
    /^\/groceries\/(?!current$|lists$)[^/]+$/.test(pathname);
  const isGroceriesPlanEditRoute = /^\/groceries\/[^/]+\/edit$/.test(pathname);
  const shouldShowRecipeTopbarSkeleton = isRecipeDetailRoute && !config;
  const shouldShowRecipesIndexTopbarSkeleton = isRecipesIndexRoute && !config;
  const shouldShowRecipeCreateTopbarSkeleton = isRecipeCreateRoute && !config;
  const shouldShowRecipeEditTopbarSkeleton = isRecipeEditRoute && !config;
  const shouldShowIngredientsTopbarSkeleton =
    isIngredientsIndexRoute && !config;
  const shouldShowIngredientCreateTopbarSkeleton =
    isIngredientCreateRoute && !config;
  const shouldShowIngredientEditTopbarSkeleton =
    isIngredientEditRoute && !config;
  const shouldShowPlanTopbarSkeleton = isPlanDetailRoute && !config;
  const shouldShowPlanCreateTopbarSkeleton = isPlanCreateRoute && !config;
  const shouldShowGroceriesPlanTopbarSkeleton =
    isGroceriesPlanDetailRoute && !config;
  const shouldShowGroceriesPlanEditTopbarSkeleton =
    isGroceriesPlanEditRoute && !config;

  const hasBreadcrumbs = Boolean(
    config?.breadcrumbs && config.breadcrumbs.length > 0,
  );
  const showBreadcrumbSkeleton =
    pathnameExpectsBreadcrumbs(pathname) && !hasBreadcrumbs;

  const mobileBack = resolveMobileBack(config?.breadcrumbs, config?.back);
  const mobileTitle = resolveMobileTitle(config?.breadcrumbs, config?.title);

  const breadcrumbItems = useMemo(
    () => (hasBreadcrumbs ? (config?.breadcrumbs ?? []) : []),
    [config?.breadcrumbs, hasBreadcrumbs],
  );

  // Outside the app scrollport (see AppSidebarContainer) — no sticky needed.
  // border-b closes the chrome above the scrolling content + scrollbar.
  // bg-background matches the rose page canvas.
  return (
    <header className="z-20 shrink-0 border-b border-border bg-background pt-[env(safe-area-inset-top)]">
      {/*
        One header for every size, so page-provided controls mount once.
        Mobile: back · title · actions, with view controls wrapping to a second row.
        Desktop (md+): breadcrumbs · view controls · actions (the sidebar toggle lives in the sidebar footer).
      */}
      <div className="relative flex flex-wrap items-center gap-x-1 px-2 md:h-14 md:flex-nowrap md:gap-2 md:px-4">
        {mobileBack ? (
          // No inline padding: with the 8px row padding and the chevron's own 8px inset,
          // the glyph lands on the 16px gutter, mirroring the trailing button's edge.
          <Button asChild variant="ghost" className="relative z-10 h-11 max-w-[30%] shrink-0 gap-0.5 px-0 has-[>svg]:px-0 text-primary hover:text-primary md:hidden">
            <Link href={mobileBack.href} aria-label={`Back to ${mobileBack.label}`}>
              <ChevronLeft className="size-6" aria-hidden />
              <span className="truncate type-body font-medium">{mobileBack.label}</span>
            </Link>
          </Button>
        ) : null}
        <div className="flex h-14 min-w-0 flex-1 items-center md:hidden">
          {showBreadcrumbSkeleton && !mobileTitle ? (
            <Skeleton className={cn("h-6 w-32 rounded-sm", mobileBack ? "mx-auto" : "ml-2")} />
          ) : (
            mobileBack ? (
              <div className="pointer-events-none absolute inset-x-0 top-0 flex h-14 items-center justify-center">
                <h1 className="w-2/5 truncate text-center type-body font-semibold text-foreground">{mobileTitle}</h1>
              </div>
            ) : (
              <h1 className="min-w-0 flex-1 truncate px-2 type-h2 font-display text-foreground">{mobileTitle}</h1>
            )
          )}
        </div>
        <div className="hidden min-w-0 shrink overflow-hidden md:block">
          {showBreadcrumbSkeleton ? <BreadcrumbRowSkeleton /> : null}
          {!showBreadcrumbSkeleton && hasBreadcrumbs ? (
            <Suspense fallback={<BreadcrumbRowSkeleton />}>
              <TopbarBreadcrumbs items={breadcrumbItems} />
            </Suspense>
          ) : null}
        </div>
        {config?.leftContent ? (
          <div className="order-last flex min-w-0 basis-full items-center gap-2 overflow-x-auto px-2 pb-2 md:order-none md:basis-auto md:overflow-visible md:px-0 md:pb-0">
            {config.leftContent}
          </div>
        ) : null}
        <div className="relative ml-auto flex shrink-0 items-center justify-end gap-1 md:gap-2">
          {config?.autosave ? <TopbarSaveStatus /> : null}
          {shouldShowRecipeTopbarSkeleton ? (
            <>
              <Skeleton className="h-9 w-24 rounded-md" />
              <Skeleton className="h-9 w-9 rounded-md" />
            </>
          ) : null}
          {shouldShowRecipesIndexTopbarSkeleton ? (
            <Skeleton className="h-9 w-28 rounded-md" />
          ) : null}
          {shouldShowRecipeCreateTopbarSkeleton ? (
            <>
              <Skeleton className="h-9 w-20 rounded-md" />
              <Skeleton className="h-9 w-28 rounded-md" />
            </>
          ) : null}
          {shouldShowRecipeEditTopbarSkeleton ? (
            <>
              <Skeleton className="h-9 w-20 rounded-md" />
              <Skeleton className="h-9 w-28 rounded-md" />
            </>
          ) : null}
          {shouldShowIngredientsTopbarSkeleton ? (
            <Skeleton className="h-9 w-44 rounded-md" />
          ) : null}
          {shouldShowIngredientCreateTopbarSkeleton ? (
            <>
              <Skeleton className="h-9 w-20 rounded-md" />
              <Skeleton className="h-9 w-36 rounded-md" />
            </>
          ) : null}
          {shouldShowIngredientEditTopbarSkeleton ? (
            <>
              <Skeleton className="h-9 w-20 rounded-md" />
              <Skeleton className="h-9 w-32 rounded-md" />
              <Skeleton className="h-9 w-9 rounded-md" />
            </>
          ) : null}
          {shouldShowPlanTopbarSkeleton ? (
            <>
              <Skeleton className="h-9 w-28 rounded-md" />
              <Skeleton className="h-9 w-9 rounded-md" />
            </>
          ) : null}
          {shouldShowPlanCreateTopbarSkeleton ? (
            <>
              <Skeleton className="h-9 w-20 rounded-md" />
              <Skeleton className="h-9 w-24 rounded-md" />
            </>
          ) : null}
          {shouldShowGroceriesPlanTopbarSkeleton ? (
            <>
              <Skeleton className="h-9 w-20 rounded-md" />
              <Skeleton className="h-9 w-9 rounded-md" />
            </>
          ) : null}
          {shouldShowGroceriesPlanEditTopbarSkeleton ? (
            <>
              <Skeleton className="h-9 w-20 rounded-md" />
              <Skeleton className="h-9 w-36 rounded-md" />
            </>
          ) : null}
          <TopbarActions config={config} />
        </div>
      </div>
      {config?.subNav ? (
        <div className="border-t border-border px-gutter" data-testid="topbar-sub-nav">
          {config.subNav}
        </div>
      ) : null}
    </header>
  );
}

/**
 * Page actions. Below `md`, actions that have an icon collapse to a 44px icon button
 * (the label stays as the accessible name); text-only actions keep their label.
 */
function TopbarActions({ config }: { config: TopbarConfig | null }) {
  // Below md the primary text action lives in MobilePrimaryActionBar, not the header.
  const mobilePrimary = getMobilePrimaryAction(config?.actions);
  // The mobile header row has 8px padding, which suits ghost icons. A bordered text
  // button at the trailing edge needs the 16px gutter so it lines up with the content.
  const mobileTrailing = config?.overflowMenu
    ? undefined
    : config?.actions?.filter((action) => action !== mobilePrimary).at(-1);
  const trailingNeedsGutter =
    mobileTrailing !== undefined &&
    !mobileTrailing.icon &&
    (mobileTrailing.variant ?? "default") !== "ghost";
  return (
    <>
      {config?.badge ? (
        <Badge variant={config.badge.variant ?? "outline"}>{config.badge.label}</Badge>
      ) : null}
      {config?.rightContent ?? null}
      {config?.actions?.map((action) => {
        const variant = action.variant ?? "default";
        const iconOnly = action.size === "icon" && action.icon;
        const size = action.size ?? "sm";
        const content = iconOnly ? (
          action.icon
        ) : action.icon ? (
          <>
            <span className="contents md:hidden">{action.icon}</span>
            <span className="max-md:sr-only">{action.label}</span>
          </>
        ) : (
          action.label
        );
        const className = cn(
          !iconOnly && action.icon && "max-md:size-11 max-md:px-0",
          action === mobilePrimary && "max-md:hidden",
          action === mobileTrailing && trailingNeedsGutter && "max-md:mr-2",
        ) || undefined;

        if (action.href) {
          return (
            <Button
              key={action.id}
              asChild
              variant={variant}
              size={size}
              className={className}
              aria-label={action.ariaLabel}
              aria-busy={action.ariaBusy}
              disabled={action.disabled}
            >
              <Link href={action.href}>{content}</Link>
            </Button>
          );
        }

        return (
          <Button
            key={action.id}
            variant={variant}
            size={size}
            className={className}
            onClick={action.onClick}
            aria-label={action.ariaLabel}
            aria-busy={action.ariaBusy}
            disabled={action.disabled}
          >
            {content}
          </Button>
        );
      })}
      {config?.overflowMenu ? (
        <TopbarOverflowMenu
          config={config.overflowMenu}
          title={resolveMobileTitle(config.breadcrumbs, config.title) ?? undefined}
        />
      ) : null}
    </>
  );
}
