"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import type { TopbarOverflowMenuConfig } from "@/components/context/topbar-context";

type TopbarOverflowMenuProps = {
  config: TopbarOverflowMenuConfig;
};

export function TopbarOverflowMenu({ config }: TopbarOverflowMenuProps) {
  const isMobile = useIsMobile();
  if (isMobile) return <TopbarOverflowDrawer config={config} />;
  return <TopbarOverflowDropdown config={config} />;
}

/** Mobile: page actions as a swipe-to-dismiss bottom sheet with full-width rows. */
function TopbarOverflowDrawer({ config }: TopbarOverflowMenuProps) {
  const [open, setOpen] = useState(false);
  // Run the chosen action after the sheet finishes closing, so dialogs it opens don't fight the drawer's focus trap.
  const pendingAction = useRef<(() => void) | null>(null);
  const rowClassName =
    "flex min-h-12 w-full items-center gap-3 rounded-md px-3 text-left type-body font-medium outline-none transition-colors [&_svg]:size-5 [&_svg]:shrink-0 hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 active:bg-muted disabled:pointer-events-none disabled:opacity-50";

  return (
    <Drawer
      open={open}
      onOpenChange={setOpen}
      onAnimationEnd={(isOpen) => {
        if (isOpen || !pendingAction.current) return;
        const action = pendingAction.current;
        pendingAction.current = null;
        action();
      }}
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
      <DrawerContent>
        <DrawerHeader className="sr-only">
          <DrawerTitle>{config.ariaLabel}</DrawerTitle>
          <DrawerDescription>Actions for this page</DrawerDescription>
        </DrawerHeader>
        <ul className="flex flex-col gap-tight p-2 pt-4">
          {config.items.map((item, index) => {
            const separated = item.destructive && config.items.findIndex((i) => i.destructive) === index && index > 0;
            const className = cn(rowClassName, item.destructive ? "text-destructive" : "text-foreground");
            return (
              <li key={item.id} className={cn(separated && "mt-2 border-t border-border pt-2")}>
                {item.href ? (
                  <Link href={item.href} className={className} aria-disabled={item.disabled} onClick={() => setOpen(false)}>
                    {item.icon}
                    {item.label}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className={className}
                    disabled={item.disabled}
                    onClick={() => {
                      pendingAction.current = item.onSelect ?? null;
                      setOpen(false);
                    }}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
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
              <Link href={item.href}>{item.label}</Link>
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
