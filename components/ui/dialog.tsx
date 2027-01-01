"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * DialogContent tells its DialogHeader whether to draw the close button in the title row.
 * A header registers itself so a dialog without one keeps the corner close button.
 */
type DialogContentContextValue = {
  showCloseButton: boolean;
  registerHeader: () => () => void;
};

const DialogContentContext = React.createContext<DialogContentContextValue | null>(null);

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50",
        className
      )}
      {...props}
    />
  );
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  onOpenAutoFocus,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean;
}) {
  const [headerCount, setHeaderCount] = React.useState(0);
  const registerHeader = React.useCallback(() => {
    setHeaderCount((count) => count + 1);
    return () => setHeaderCount((count) => count - 1);
  }, []);
  const contextValue = React.useMemo(
    () => ({ showCloseButton, registerHeader }),
    [showCloseButton, registerHeader],
  );

  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          // 16px top: the title line adds ~7.5px above its capitals, so they sit ~24px from the edge.
          "bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border px-6 pt-4 pb-6 shadow-lg duration-200 outline-none sm:max-w-lg",
          className
        )}
        onOpenAutoFocus={(event) => {
          onOpenAutoFocus?.(event);
          if (event.defaultPrevented) return;
          // The close button comes first in the header; focus the first field or action instead.
          const content = event.currentTarget as HTMLElement | null;
          const target = Array.from(
            content?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? [],
          ).find((element) => !element.closest('[data-slot="dialog-close"]'));
          if (target) {
            event.preventDefault();
            target.focus();
          }
        }}
        {...props}
      >
        <DialogContentContext.Provider value={contextValue}>
          {children}
        </DialogContentContext.Provider>
        {/* Dialogs that host their own titled form have no DialogHeader: keep the corner button. */}
        {showCloseButton && headerCount === 0 && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            className="ring-offset-background data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-primary focus-visible:ring-[3px] focus-visible:ring-primary/25"
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  const context = React.useContext(DialogContentContext);
  const showClose = context?.showCloseButton ?? false;
  const registerHeader = context?.registerHeader;

  React.useLayoutEffect(() => {
    if (!showClose || !registerHeader) return;
    return registerHeader();
  }, [showClose, registerHeader]);

  if (!showClose) {
    return (
      <div
        data-slot="dialog-header"
        className={cn("flex flex-col gap-item text-center sm:text-left", className)}
        {...props}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      data-slot="dialog-header"
      className={cn("flex items-start gap-item text-center sm:text-left", className)}
      {...props}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-item">{children}</div>
      <DialogPrimitive.Close asChild>
        {/* 28px = the type-h2 line height, so the X centres on the first title line. Coarse pointers
            get a 44px target; negative margins keep the glyph where it is. The right margin pulls
            the glyph (button inset + Lucide's own 4px) flush with the 24px content edge. */}
        <Button
          data-slot="dialog-close"
          variant="ghost"
          size="icon-sm"
          aria-label="Close"
          className="size-7 shrink-0 -mr-2.5 text-muted-foreground pointer-coarse:-my-2 pointer-coarse:-mr-4.5"
        >
          <XIcon />
        </Button>
      </DialogPrimitive.Close>
    </div>
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  );
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("type-h2", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
