"use client";

import type { ComponentProps, ReactNode } from "react";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

export type TaskPanelProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  footer?: ReactNode;
  mobileViewport?: { height: number; bottomInset: number } | null;
  children: ReactNode;
};

export function TaskPanel({ open, onOpenChange, title, description, footer, mobileViewport, children }: TaskPanelProps) {
  const isMobile = useIsMobile();
  const closeButton = (
    <Button type="button" variant="ghost" size="icon-sm" aria-label="Close">
      <XIcon />
    </Button>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} repositionInputs={mobileViewport == null}>
        <DrawerContent
          className="h-5/6 data-[vaul-drawer-direction=bottom]:max-h-none"
          style={mobileViewport ? { bottom: mobileViewport.bottomInset, height: Math.min((window.innerHeight * 5) / 6, mobileViewport.height) } : undefined}
        >
          <DrawerHeader className="flex-row items-center justify-between gap-item border-b border-border px-sheet pt-1 pb-3 text-left group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
            <DrawerTitle className="min-w-0 truncate type-title text-foreground">{title}</DrawerTitle>
            <DrawerClose asChild>{closeButton}</DrawerClose>
          </DrawerHeader>
          <DrawerDescription className="sr-only">{description}</DrawerDescription>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
          {footer != null && <DrawerFooter className="border-t border-border p-sheet">{footer}</DrawerFooter>}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" showCloseButton={false} className="flex w-full flex-col gap-0 sm:max-w-md">
        <SheetHeader className="gap-1 border-b border-border p-sheet">
          <div className="flex items-center justify-between gap-item">
            <SheetTitle className="min-w-0 truncate type-h2 text-foreground">{title}</SheetTitle>
            <SheetClose asChild>{closeButton}</SheetClose>
          </div>
          <SheetDescription className="type-caption text-muted-foreground">{description}</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
        {footer != null && <SheetFooter className="border-t border-border p-sheet">{footer}</SheetFooter>}
      </SheetContent>
    </Sheet>
  );
}

/**
 * Padded content block for a TaskPanel body. Uses the same `p-sheet` as the header and footer so
 * everything lines up; `separated` adds a full-width rule below it.
 */
export function TaskPanelSection({
  separated = false,
  className,
  children,
  ...props
}: ComponentProps<"section"> & { separated?: boolean }) {
  return (
    <section
      data-slot="task-panel-section"
      data-separated={separated ? "true" : undefined}
      className={cn("p-sheet", separated && "border-b border-border", className)}
      {...props}
    >
      {children}
    </section>
  );
}
