"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { TopbarOverflowMenuConfig, TopbarOverflowMenuItem } from "@/components/context/topbar-context";

type TopbarOverflowMenuProps = {
  config: TopbarOverflowMenuConfig;
  /** Page title shown at the top of the mobile sheet, so it says what the actions apply to. */
  title?: string;
};

export function TopbarOverflowMenu({ config, title }: TopbarOverflowMenuProps) {
  const isMobile = useIsMobile();
  if (isMobile) return <TopbarOverflowDrawer config={config} title={title} />;
  return <TopbarOverflowDropdown config={config} />;
}

/** Vaul's close animation is 0.5s. */
const DRAWER_CLOSE_MS = 500;

/** Sheet actions are Buttons (44px on touch, button text), full-width and left-aligned, with 20px icons. */
const SHEET_BUTTON_CLASS = "h-11 w-full justify-start gap-3 px-4 [&_svg:not([class*='size-'])]:size-5";

/**
 * Mobile: page actions as a swipe-to-dismiss bottom sheet — a stack of outline Buttons, then a
 * separator and the destructive actions in red (same grouping as the desktop menu).
 */
function TopbarOverflowDrawer({ config, title }: TopbarOverflowMenuProps) {
  const [open, setOpen] = useState(false);
  // Run the chosen action after the sheet finishes closing, so dialogs it opens don't fight the drawer's focus trap.
  const pendingAction = useRef<(() => void) | null>(null);
  // Vaul reports the end of its close animation only for closes it starts itself (drag, overlay),
  // not when we set `open` to false, so wait out the animation here.
  useEffect(() => {
    if (open || !pendingAction.current) return;
    const timer = setTimeout(() => {
      const action = pendingAction.current;
      pendingAction.current = null;
      action?.();
    }, DRAWER_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [open]);
  const safeItems = config.items.filter((item) => !item.destructive);
  const destructiveItems = config.items.filter((item) => item.destructive);

  function renderItem(item: TopbarOverflowMenuItem) {
    const className = cn(
      SHEET_BUTTON_CLASS,
      item.destructive && "text-destructive hover:text-destructive",
    );
    if (item.href) {
      return (
        <Button
          key={item.id}
          asChild
          variant="outline"
          className={cn(className, item.disabled && "pointer-events-none opacity-50")}
        >
          <Link href={item.href} aria-disabled={item.disabled} onClick={() => setOpen(false)}>
            {item.icon}
            {item.label}
          </Link>
        </Button>
      );
    }
    return (
      <Button
        key={item.id}
        type="button"
        variant="outline"
        className={className}
        disabled={item.disabled}
        onClick={() => {
          pendingAction.current = item.onSelect ?? null;
          setOpen(false);
        }}
      >
        {item.icon}
        {item.label}
      </Button>
    );
  }

  return (
    <Drawer
      open={open}
      onOpenChange={setOpen}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-lg"
        aria-label={config.ariaLabel}
        onClick={() => setOpen(true)}
      >
        <MoreHorizontal className="size-5" />
      </Button>
      {/* `bg-border` makes the drag handle visible on the page-tinted sheet. */}
      <DrawerContent className="[&>div:first-child]:bg-border">
        <DrawerHeader className="px-4 pt-3 pb-item text-left group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
          <DrawerTitle className="type-label text-muted-foreground">{title ?? config.ariaLabel}</DrawerTitle>
          <DrawerDescription className="sr-only">{config.ariaLabel}</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-item px-4 pb-4">
          {safeItems.map(renderItem)}
          {safeItems.length > 0 && destructiveItems.length > 0 ? <Separator className="my-tight" /> : null}
          {destructiveItems.map(renderItem)}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function TopbarOverflowDropdown({ config }: TopbarOverflowMenuProps) {
  const firstDestructiveIndex = config.items.findIndex(
    (item) => item.destructive,
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={config.ariaLabel}
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {config.items.map((item, index) => {
          const showSeparatorBefore =
            firstDestructiveIndex >= 0 && index === firstDestructiveIndex;

          const menuItem = item.href ? (
            <DropdownMenuItem
              key={item.id}
              asChild
              disabled={item.disabled}
              variant={item.destructive ? "destructive" : "default"}
            >
              <Link href={item.href}>
                {item.icon}
                {item.label}
              </Link>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              key={item.id}
              disabled={item.disabled}
              variant={item.destructive ? "destructive" : "default"}
              onSelect={() => item.onSelect?.()}
            >
              {item.icon}
              {item.label}
            </DropdownMenuItem>
          );

          if (!showSeparatorBefore) {
            return menuItem;
          }

          return (
            <span key={`${item.id}-group`}>
              <DropdownMenuSeparator />
              {menuItem}
            </span>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
