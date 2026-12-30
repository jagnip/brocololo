"use client";

// PROTOTYPE — "One View control": every *how I see the list* setting (aisle order, bought items)
// sits behind a single View button that summarises the current state. Popover on desktop,
// bottom sheet on mobile (matches the ⋯ menu's Desktop/Drawer split). ⋯ keeps list actions only.
import { useState } from "react";
import type { ReactNode } from "react";
import { Pencil, Plus, SlidersHorizontal } from "lucide-react";
import { TopbarConfigController } from "@/components/topbar-config";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { MockGroceryDialogs, MockGroceryList, layoutLabel, useMockGroceries, type MockGroceries } from "../../_shared/mock-groceries";
import { SectionLinks, baseTopbar, listActions } from "./shared";

function ViewPanel({
  g,
  showBought,
  setShowBought,
  onManage,
}: {
  g: MockGroceries;
  showBought: boolean;
  setShowBought: (v: boolean) => void;
  onManage: (mode: "edit" | "create") => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 type-overline">Aisle order</legend>
        <div role="radiogroup" aria-label="Supermarket layout" className="flex flex-col gap-1">
          {g.layouts.map((l) => {
            const checked = l.id === g.activeLayout.id;
            return (
              <button
                key={l.id}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => g.switchLayout(l.id)}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-md border px-3 text-left type-body outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  checked ? "border-primary bg-accent text-foreground" : "border-border bg-card hover:bg-muted/40",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "flex size-4 shrink-0 items-center justify-center rounded-full border",
                    checked ? "border-primary" : "border-input",
                  )}
                >
                  {checked ? <span className="size-2 rounded-full bg-primary" /> : null}
                </span>
                <span className="min-w-0 flex-1 truncate">{layoutLabel(l)}</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button type="button" variant="ghost" size="sm" disabled={g.activeLayout.isBuiltIn} onClick={() => onManage("edit")}>
            <Pencil aria-hidden />
            Edit aisle order
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => onManage("create")}>
            <Plus aria-hidden />
            New layout
          </Button>
        </div>
      </fieldset>
      <Separator />
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 type-body text-foreground">
        <span>
          Show bought items <span className="tabular-nums text-muted-foreground">({g.boughtCount})</span>
        </span>
        <Switch checked={showBought} onCheckedChange={setShowBought} />
      </label>
    </div>
  );
}

function ViewTrigger({ g, showBought, ...props }: { g: MockGroceries; showBought: boolean } & React.ComponentProps<typeof Button>) {
  return (
    <Button variant="outline" className="min-w-0 max-w-full justify-start" {...props}>
      <SlidersHorizontal className="text-muted-foreground" aria-hidden />
      <span className="min-w-0 truncate">
        {layoutLabel(g.activeLayout)}
        <span className="text-muted-foreground"> · {showBought ? "showing bought" : `${g.boughtCount} bought hidden`}</span>
      </span>
    </Button>
  );
}

function ViewControl({ g, showBought, setShowBought }: { g: MockGroceries; showBought: boolean; setShowBought: (v: boolean) => void }) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<null | (() => void)>(null);

  const manage = (mode: "edit" | "create") => {
    // Open the layout dialog after the overlay closes so focus traps don't fight.
    setOpen(false);
    if (isMobile) setPending(() => () => g.setLayoutDialog(mode));
    else window.setTimeout(() => g.setLayoutDialog(mode), 0);
  };

  const panel: ReactNode = <ViewPanel g={g} showBought={showBought} setShowBought={setShowBought} onManage={manage} />;

  if (isMobile) {
    return (
      <Drawer
        open={open}
        onOpenChange={setOpen}
        onAnimationEnd={(isOpen) => {
          if (isOpen || !pending) return;
          pending();
          setPending(null);
        }}
      >
        <ViewTrigger g={g} showBought={showBought} onClick={() => setOpen(true)} aria-label="View options" />
        <DrawerContent className="[&>div:first-child]:bg-border">
          <DrawerHeader className="px-4 pt-3 pb-item text-left group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
            <DrawerTitle className="type-label text-muted-foreground">View</DrawerTitle>
            <DrawerDescription className="sr-only">Aisle order and bought items</DrawerDescription>
          </DrawerHeader>
          <div className="px-4 pb-6">{panel}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <ViewTrigger g={g} showBought={showBought} aria-label="View options" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80">
        {panel}
      </PopoverContent>
    </Popover>
  );
}

export function V3ViewMenu() {
  const g = useMockGroceries();
  const [showBought, setShowBought] = useState(false);

  return (
    <>
      <TopbarConfigController config={baseTopbar({ overflowMenu: { ariaLabel: "Grocery list actions", items: listActions(g) } })} />
      <SectionLinks />
      <div className="page-container space-y-8 py-8">
        <div className="space-y-6">
          <header className="flex items-center">
            <ViewControl g={g} showBought={showBought} setShowBought={setShowBought} />
          </header>
          <MockGroceryList g={g} mode={showBought ? "all" : "to-buy"} />
        </div>
      </div>
      <MockGroceryDialogs g={g} />
    </>
  );
}
