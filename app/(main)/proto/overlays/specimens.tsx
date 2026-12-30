"use client";

// PROTOTYPE — every slideout in the app (plus dialogs for reference), copied from the production
// markup so each can open on one page. Delete with /proto.
import type { CSSProperties, ReactNode } from "react";
import { CalendarDays, ChefHat, ClipboardList, Copy, Pencil, Search, ShoppingCart, Trash2, X } from "lucide-react";
import { SearchInput } from "@/components/search";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { BrowsePanel } from "../saved-list-add/variants";
import { useMockSavedLists } from "../_shared/mock-saved-lists";
import { TaskPanel } from "./task-panel";

export type Role = "task" | "menu" | "navigation" | "dialog";
export type Fix = "current" | "proposed";

export type OverlaySpecimen = {
  id: string;
  name: string;
  role: Role;
  /** Which device form this specimen represents; the audit forces it so both measure on one screen. */
  form: "phone" | "desktop";
  source: string;
  render: (props: { open: boolean; onOpenChange: (open: boolean) => void; fix: Fix }) => ReactNode;
};

// ── Shared bodies ─────────────────────────────────────────────────────────────────────────────
const RECIPES = [
  { id: "r1", name: "Shakshuka with feta and za'atar flatbreads", meta: "Breakfast · 25 min" },
  { id: "r2", name: "Overnight oats", meta: "Breakfast · 5 min" },
  { id: "r3", name: "Bacalhau à Brás (cod, egg and straw potatoes)", meta: "Lunch · 40 min" },
  { id: "r4", name: "Greek yoghurt bowl", meta: "Breakfast · 5 min" },
];

/** Stand-in for the Log "Add to breakfast" picker body: search, then recipe rows. */
function LogPickBody() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-item overflow-y-auto p-sheet">
      <SearchInput placeholder="Search recipes" queryParam="proto-overlay-q" resetParamsOnChange={[]} />
      <ul className="flex flex-col gap-item">
        {RECIPES.map((r) => (
          <li key={r.id} className="flex min-h-14 items-center gap-item rounded-md border border-border bg-card p-nest">
            <ChefHat className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="flex min-w-0 flex-col">
              <span className="truncate type-title">{r.name}</span>
              <span className="type-caption text-muted-foreground">{r.meta}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BrowseBody() {
  const s = useMockSavedLists("party");
  return <BrowsePanel s={s} />;
}

function BrowseFooter({ onDone }: { onDone: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="type-body tabular-nums text-muted-foreground">12 in this list</span>
      <Button onClick={onDone}>Done</Button>
    </div>
  );
}

/** Same class as components/topbar-overflow-menu.tsx SHEET_BUTTON_CLASS. */
const SHEET_BUTTON_CLASS = "h-11 w-full justify-start gap-3 px-4 [&_svg:not([class*='size-'])]:size-5";

export const OVERLAY_SPECIMENS: OverlaySpecimen[] = [
  // ── Task panels ───────────────────────────────────────────────────────────────────────────
  {
    id: "log-phone",
    name: "Log · add or edit meal",
    role: "task",
    form: "phone",
    source: "components/log/log-meals-panel.tsx:998",
    render: ({ open, onOpenChange, fix }) =>
      fix === "proposed" ? (
        <TaskPanel form="phone" open={open} onOpenChange={onOpenChange} title="Add to breakfast" description="Pick a recipe or add a custom meal">
          <LogPickBody />
        </TaskPanel>
      ) : (
        // Verbatim composition: bottom Sheet, own ✕ in a bordered header row, no handle, no swipe.
        <Sheet open={open} onOpenChange={onOpenChange}>
          <SheetContent side="bottom" className="h-5/6 gap-0 overflow-hidden" showCloseButton={false}>
            <SheetHeader className="shrink-0 flex-row items-center justify-between gap-item border-b py-3">
              <SheetTitle className="min-w-0 truncate">Add to breakfast</SheetTitle>
              <SheetClose asChild>
                <Button type="button" variant="ghost" size="icon-sm" className="-mr-2 shrink-0" aria-label="Close">
                  <X className="size-4" />
                </Button>
              </SheetClose>
            </SheetHeader>
            <div className="flex min-h-0 flex-1 flex-col">
              <LogPickBody />
            </div>
          </SheetContent>
        </Sheet>
      ),
  },
  {
    id: "browse-desktop",
    name: "Saved list · add items",
    role: "task",
    form: "desktop",
    source: "proto/saved-list-add V4 (new)",
    render: ({ open, onOpenChange, fix }) =>
      fix === "proposed" ? (
        <TaskPanel
          form="desktop"
          open={open}
          onOpenChange={onOpenChange}
          title="Add items"
          description="Tap items to add or remove them. Changes save as you go."
          footer={<BrowseFooter onDone={() => onOpenChange(false)} />}
        >
          <BrowseBody />
        </TaskPanel>
      ) : (
        // As first built: Sheet defaults (small title, primitive ✕ in the corner).
        <Sheet open={open} onOpenChange={onOpenChange}>
          <SheetContent side="right" className="flex flex-col gap-0 sm:max-w-md">
            <SheetHeader>
              <SheetTitle>Add items</SheetTitle>
              <SheetDescription>Tap items to add or remove them. Changes save as you go.</SheetDescription>
            </SheetHeader>
            <BrowseBody />
            <SheetFooter className="border-t border-border">
              <BrowseFooter onDone={() => onOpenChange(false)} />
            </SheetFooter>
          </SheetContent>
        </Sheet>
      ),
  },
  {
    id: "browse-phone",
    name: "Saved list · add items",
    role: "task",
    form: "phone",
    source: "proto/saved-list-add V4 (new)",
    render: ({ open, onOpenChange, fix }) =>
      fix === "proposed" ? (
        <TaskPanel
          form="phone"
          open={open}
          onOpenChange={onOpenChange}
          title="Add items"
          description="Tap items to add or remove them. Changes save as you go."
          footer={<BrowseFooter onDone={() => onOpenChange(false)} />}
        >
          <BrowseBody />
        </TaskPanel>
      ) : (
        // As first built: copied the overflow menu's muted label title, no ✕.
        <Drawer open={open} onOpenChange={onOpenChange}>
          <DrawerContent className="h-5/6 [&>div:first-child]:bg-border">
            <DrawerHeader className="px-4 pt-3 pb-item text-left">
              <DrawerTitle className="type-label text-muted-foreground">Add items</DrawerTitle>
              <DrawerDescription className="sr-only">Browse the catalog and tap items to add them</DrawerDescription>
            </DrawerHeader>
            <BrowseBody />
            <DrawerFooter>
              <BrowseFooter onDone={() => onOpenChange(false)} />
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      ),
  },

  // ── Menu ──────────────────────────────────────────────────────────────────────────────────
  {
    id: "overflow-phone",
    name: "Page actions ⋯",
    role: "menu",
    form: "phone",
    source: "components/topbar-overflow-menu.tsx:111",
    // Unchanged in the proposal: a menu, not a task.
    render: ({ open, onOpenChange }) => (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="[&>div:first-child]:bg-border">
          <DrawerHeader className="px-4 pt-3 pb-item text-left group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
            <DrawerTitle className="type-label text-muted-foreground">Dec 29 – Jan 4</DrawerTitle>
            <DrawerDescription className="sr-only">Grocery list actions</DrawerDescription>
          </DrawerHeader>
          <div className="flex flex-col gap-item px-4 pb-4">
            <Button variant="outline" className={SHEET_BUTTON_CLASS} onClick={() => onOpenChange(false)}>
              <ShoppingCart />
              Share list
            </Button>
            <Button variant="outline" className={SHEET_BUTTON_CLASS} onClick={() => onOpenChange(false)}>
              <Copy />
              Save as list
            </Button>
            <Separator className="my-tight" />
            <Button variant="outline" className={cn(SHEET_BUTTON_CLASS, "text-destructive hover:text-destructive")} onClick={() => onOpenChange(false)}>
              <Trash2 />
              Delete list
            </Button>
          </div>
        </DrawerContent>
      </Drawer>
    ),
  },

  // ── Navigation ────────────────────────────────────────────────────────────────────────────
  {
    id: "sidebar-phone",
    name: "Mobile sidebar",
    role: "navigation",
    form: "phone",
    source: "components/ui/sidebar.tsx:187",
    // Primitive-owned; unchanged.
    render: ({ open, onOpenChange }) => (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          className="bg-sidebar text-sidebar-foreground w-(--sidebar-width) p-0 [&>button]:hidden"
          style={{ "--sidebar-width": "18rem" } as CSSProperties}
          side="left"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Sidebar</SheetTitle>
            <SheetDescription>Displays the mobile sidebar.</SheetDescription>
          </SheetHeader>
          <nav className="flex flex-col gap-1 p-2">
            {[
              { label: "Meal plan", icon: <CalendarDays className="size-4" /> },
              { label: "Log", icon: <ClipboardList className="size-4" /> },
              { label: "Groceries", icon: <ShoppingCart className="size-4" /> },
              { label: "My recipes", icon: <ChefHat className="size-4" /> },
              { label: "Catalog", icon: <Search className="size-4" /> },
            ].map((l) => (
              <span key={l.label} className="flex h-11 items-center gap-2 rounded-md px-2 type-body">
                {l.icon}
                {l.label}
              </span>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
    ),
  },

  // ── Dialogs, for title comparison only ────────────────────────────────────────────────────
  {
    id: "dialog",
    name: "Dialog (23 in the app)",
    role: "dialog",
    form: "desktop",
    source: "components/ui/dialog.tsx · e.g. groceries share",
    render: ({ open, onOpenChange }) => (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename list</DialogTitle>
            <DialogDescription>Names show in Saved lists and the picker.</DialogDescription>
          </DialogHeader>
          <p className="rounded-md border border-border p-nest type-body">
            Nelson&apos;s birthday barbecue — 14 people, vegetarian options
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={() => onOpenChange(false)}>
              <Pencil />
              Save name
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    ),
  },
  {
    id: "alert",
    name: "AlertDialog",
    role: "dialog",
    form: "desktop",
    source: "components/ui/alert-dialog.tsx · e.g. delete list",
    render: ({ open, onOpenChange }) => (
      <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this list?</AlertDialogTitle>
            <AlertDialogDescription>Its 12 items are removed. Recipes and the catalog stay as they are.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction>Delete list</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    ),
  },
];
