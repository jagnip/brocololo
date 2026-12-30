"use client";

// PROTOTYPE — the proposed Task panel: one wrapper, two forms. Would become components/task-panel.tsx,
// composing Sheet and Drawer without editing components/ui. Delete with /proto.
import type { ReactNode } from "react";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";

export type TaskPanelProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Visible under the title on desktop; read by screen readers only on phones, where space is short. */
  description: string;
  /** Only for a real action beyond closing (e.g. count + Done). Sits above a top border. */
  footer?: ReactNode;
  /** Starts flush under the header separator and pads itself with p-sheet. */
  children: ReactNode;
  /** "auto" follows useIsMobile; the audit forces a form so both can be measured on one screen. */
  form?: "auto" | "phone" | "desktop";
};

function CloseButton() {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      className="-mr-2 shrink-0"
      aria-label="Close"
    >
      <XIcon className="size-4" />
    </Button>
  );
}

export function TaskPanel({
  open,
  onOpenChange,
  title,
  description,
  footer,
  children,
  form = "auto",
}: TaskPanelProps) {
  const isMobile = useIsMobile();
  const phone = form === "phone" || (form === "auto" && isMobile);

  if (phone) {
    // Phone: bottom Drawer: drag handle, swipe to dismiss, title row with ✕.
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="h-5/6 [&>div:first-child]:bg-border">
          {/* Separator under the header (as the Log sheet). pt-1: the drag handle above already gives the top air. */}
          <DrawerHeader className="flex-row items-center justify-between gap-item border-b border-border px-sheet pt-1 pb-3 text-left group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
            <DrawerTitle className="min-w-0 truncate type-title text-foreground">
              {title}
            </DrawerTitle>
            <DrawerClose asChild>
              <CloseButton />
            </DrawerClose>
          </DrawerHeader>
          <DrawerDescription className="sr-only">
            {description}
          </DrawerDescription>
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
          {footer ? (
            <DrawerFooter className="border-t border-border p-sheet">
              {footer}
            </DrawerFooter>
          ) : null}
        </DrawerContent>
      </Drawer>
    );
  }

  // Desktop: right Sheet: page-level title, ✕ on the title row, caption below.
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex flex-col gap-0 sm:max-w-md"
        showCloseButton={false}
      >
        <SheetHeader className="gap-1 border-b border-border p-sheet">
          <div className="flex items-center justify-between gap-item">
            <SheetTitle className="min-w-0 truncate type-h2 text-foreground">
              {title}
            </SheetTitle>
            <SheetClose asChild>
              <CloseButton />
            </SheetClose>
          </div>
          <SheetDescription className="type-caption text-muted-foreground">
            {description}
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        {footer ? (
          <SheetFooter className="border-t border-border p-sheet">
            {footer}
          </SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
