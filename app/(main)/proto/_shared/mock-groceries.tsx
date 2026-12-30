"use client";

// PROTOTYPE — local-state stand-ins for the grocery list, row and dialogs. Delete with /proto.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { GroceriesLayoutCategoryList } from "@/components/groceries/groceries-layout-category-list";
import { IngredientIcon } from "@/components/ingredient-icon";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { NoMatch } from "./no-match";
import { CATEGORIES, FIXTURES, type MockItem, type MockLayout } from "./mock-data";
import { textMatches } from "./text-match";
import { useDataState } from "./data-toggle";
import { LIST_SECTION, LIST_SECTIONS, SectionHeading } from "./list-section";

export type ListMode = "all" | "to-buy" | "bought";

export function useMockGroceries(fixtureKey = "demo") {
  const fixture = FIXTURES[fixtureKey] ?? FIXTURES.demo;
  const [items, setItems] = useState<MockItem[]>(fixture.items);
  const [layouts, setLayouts] = useState<MockLayout[]>(fixture.layouts);
  const [activeLayoutId, setActiveLayoutId] = useState(fixture.activeLayoutId);
  const [layoutDialog, setLayoutDialog] = useState<null | "edit" | "create">(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const activeLayout = layouts.find((l) => l.id === activeLayoutId) ?? layouts[0];
  const boughtCount = items.filter((i) => i.purchased).length;
  const toBuyCount = items.length - boughtCount;

  const toggle = useCallback((id: string, purchased: boolean) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, purchased } : i)));
  }, []);

  // Simulates the layout round-trip so the list pulses in place like production.
  const switchLayout = useCallback((id: string) => {
    setActiveLayoutId(id);
    setPending(true);
    window.setTimeout(() => setPending(false), 450);
  }, []);

  const saveLayout = useCallback(
    (input: { id: string | null; name: string; order: string[] }) => {
      if (input.id) {
        setLayouts((prev) => prev.map((l) => (l.id === input.id ? { ...l, name: input.name, order: input.order } : l)));
        switchLayout(input.id);
      } else {
        const id = `custom-${Date.now()}`;
        setLayouts((prev) => [...prev, { id, name: input.name, isBuiltIn: false, order: input.order }]);
        switchLayout(id);
      }
    },
    [switchLayout],
  );

  return {
    items,
    toggle,
    layouts,
    activeLayout,
    switchLayout,
    saveLayout,
    pending,
    boughtCount,
    toBuyCount,
    layoutDialog,
    setLayoutDialog,
    shareOpen,
    setShareOpen,
    deleteOpen,
    setDeleteOpen,
  };
}

export type MockGroceries = ReturnType<typeof useMockGroceries>;

export function layoutLabel(layout: MockLayout) {
  return layout.isBuiltIn ? "Default" : layout.name;
}

const EXIT_MS = 220;

/** Same row surface, typography and tick behaviour as `GroceriesPersistedItemRow`, without server actions. */
function MockRow({
  row,
  struck,
  exiting,
  onToggle,
}: {
  row: MockItem;
  struck: boolean;
  exiting: boolean;
  onToggle: (next: boolean) => void;
}) {
  // PROTOTYPE comparison (?rows=catalog): Catalog's inner row spacing, 28px icon and 8px gaps.
  const catalogRows = useDataState("rows", "current") === "catalog";
  const gap = catalogRows ? "gap-item" : "gap-3";
  return (
    <li
      className={cn(
        "mb-item grid transition-[grid-template-rows,opacity,margin-bottom] duration-200 ease-out",
        exiting ? "pointer-events-none mb-0 opacity-0 grid-rows-[0fr]" : "grid-rows-[1fr]",
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="rounded-md border border-border bg-card transition-colors duration-200 hover:bg-muted/40">
          <div
            className={cn("flex min-h-14 cursor-pointer items-center justify-between p-nest", gap)}
            role="button"
            tabIndex={0}
            aria-label={`Toggle bought for ${row.name}`}
            aria-pressed={row.purchased}
            onClick={() => onToggle(!row.purchased)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onToggle(!row.purchased);
              }
            }}
          >
            <div className={cn("flex min-w-0 flex-1 items-start", gap)}>
              <div className={cn("self-start", !catalogRows && "-mt-0.5")}>
                <IngredientIcon icon={row.icon} name={row.name} size={catalogRows ? 28 : 20} />
              </div>
              <div className="min-w-0 space-y-1">
                <span
                  className={cn(
                    "block min-w-0 truncate type-title",
                    struck ? "text-muted-foreground line-through" : "text-foreground",
                  )}
                >
                  {row.name}
                </span>
                <div
                  className={cn(
                    "flex flex-wrap items-center gap-x-2 gap-y-1 type-body text-muted-foreground",
                    struck && "line-through",
                  )}
                >
                  {row.amount ? <span className="shrink-0">{row.amount}</span> : null}
                  {row.recipes.length > 0 ? (
                    <span className="flex flex-wrap items-center gap-1.5">
                      {row.recipes.map((name) => (
                        // Badge is a centred inline-flex, so `truncate` on it clips both ends. The text
                        // needs its own shrinkable span to end in an ellipsis; title shows the full name.
                        <Badge key={name} variant="secondary" className="max-w-48" title={name}>
                          <span className="min-w-0 truncate">{name}</span>
                        </Badge>
                      ))}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
            <div className="-mt-0.5 flex shrink-0 self-start" onClick={(event) => event.stopPropagation()}>
              <Checkbox
                className="h-5 w-5 rounded-full"
                checked={row.purchased}
                onCheckedChange={(checked) => onToggle(checked === true)}
                aria-label={`Mark ${row.name} as bought`}
              />
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

/**
 * The list body. `to-buy` hides bought rows (with the production collapse), `bought` shows only
 * bought rows (unticking collapses them), `all` shows everything struck through.
 */
/** Row visibility before the category filter — also used for chip counts. */
export function groceryRowVisible(row: MockItem, mode: ListMode, query: string) {
  return (
    textMatches(query, row.name) &&
    (mode === "all" || (mode === "to-buy" ? !row.purchased : row.purchased))
  );
}

export function MockGroceryList({
  g,
  mode,
  query = "",
  categoryId = null,
}: {
  g: MockGroceries;
  mode: ListMode;
  query?: string;
  categoryId?: string | null;
}) {
  const [exiting, setExiting] = useState<Set<string>>(new Set());
  const [animating, setAnimating] = useState<Set<string>>(new Set());
  const timers = useRef(new Map<string, number>());

  useEffect(() => {
    const map = timers.current;
    return () => map.forEach((t) => window.clearTimeout(t));
  }, []);

  const onToggle = (row: MockItem, next: boolean) => {
    g.toggle(row.id, next);
    const leaves = (mode === "to-buy" && next) || (mode === "bought" && !next);
    if (!leaves) return;
    setExiting((s) => new Set(s).add(row.id));
    requestAnimationFrame(() => setAnimating((s) => new Set(s).add(row.id)));
    timers.current.set(
      row.id,
      window.setTimeout(() => {
        setExiting((s) => {
          const nextSet = new Set(s);
          nextSet.delete(row.id);
          return nextSet;
        });
        setAnimating((s) => {
          const nextSet = new Set(s);
          nextSet.delete(row.id);
          return nextSet;
        });
      }, EXIT_MS),
    );
  };

  // Item names only: recipes and categories have their own controls.
  const matchesQuery = (row: MockItem) => textMatches(query, row.name);
  const visible = (row: MockItem) =>
    matchesQuery(row) &&
    (!categoryId || row.categoryId === categoryId) &&
    (exiting.has(row.id) || mode === "all" || (mode === "to-buy" ? !row.purchased : row.purchased));

  const sections = useMemo(() => {
    return g.activeLayout.order
      .map((categoryId) => ({
        category: CATEGORIES.find((c) => c.id === categoryId)!,
        rows: g.items.filter((i) => i.categoryId === categoryId && visible(i)),
      }))
      .filter((s) => s.rows.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.activeLayout, g.items, mode, exiting, query, categoryId]);

  if (sections.length === 0 && (query.trim() || categoryId)) return <NoMatch noun="items" />;

  if (sections.length === 0) {
    return (
      <section className="rounded-lg border border-border bg-card p-6 text-card-foreground shadow-xs">
        <div className="flex flex-col gap-3">
          <h2 className="type-title">{mode === "bought" ? "Nothing bought yet" : "All done"}</h2>
          <p className="type-body text-muted-foreground">
            {mode === "bought"
              ? "Items you tick off appear here, so you can untick a mistake."
              : "Everything on this list is bought."}
          </p>
        </div>
      </section>
    );
  }

  return (
    <div className={cn(LIST_SECTIONS, "data-[pending=true]:animate-pulse")} data-pending={g.pending}>
      {sections.map((section) => (
        <section key={section.category.id} id={`section-${section.category.id}`} data-category-section={section.category.id} className={LIST_SECTION}>
          <SectionHeading name={section.category.name} count={section.rows.length} />
          {/* Rows space themselves with mb-item so a bought row can collapse; the last one drops it. */}
          <ul className="flex flex-col [&>li:last-child]:mb-0">
            {section.rows.map((row) => (
              <MockRow
                key={row.id}
                row={row}
                struck={mode === "all" && row.purchased}
                exiting={animating.has(row.id)}
                onToggle={(next) => onToggle(row, next)}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function LayoutDialog({ g }: { g: MockGroceries }) {
  const mode = g.layoutDialog;
  const editTarget = g.activeLayout.isBuiltIn ? g.layouts.find((l) => !l.isBuiltIn) : g.activeLayout;
  const [name, setName] = useState("");
  const [order, setOrder] = useState<string[]>([]);

  useEffect(() => {
    if (mode === "edit" && editTarget) {
      setName(editTarget.name);
      setOrder(editTarget.order);
    } else if (mode === "create") {
      setName("");
      setOrder(CATEGORIES.map((c) => c.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  return (
    <Dialog open={mode !== null} onOpenChange={(open) => !open && g.setLayoutDialog(null)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "New supermarket layout" : "Edit supermarket layout"}</DialogTitle>
          <DialogDescription>Order the aisles the way you walk the store.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim()) return;
            g.saveLayout({ id: mode === "edit" ? (editTarget?.id ?? null) : null, name: name.trim(), order });
            g.setLayoutDialog(null);
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="proto-layout-name">Name</Label>
            <Input
              id="proto-layout-name"
              value={name}
              placeholder="e.g. Lidl, Continente"
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <GroceriesLayoutCategoryList categories={CATEGORIES} orderedCategoryIds={order} onOrderChange={setOrder} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => g.setLayoutDialog(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim()}>
              {mode === "create" ? "Create layout" : "Save layout"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ShareDialog({ g }: { g: MockGroceries }) {
  const [copied, setCopied] = useState(false);
  return (
    <Dialog open={g.shareOpen} onOpenChange={g.setShareOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share groceries</DialogTitle>
          <DialogDescription>Anyone with the link can tick items off this list.</DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input readOnly value="https://turniply.app/share/groceries/7f3a…" aria-label="Share link" />
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? <Check /> : <Copy />}
            {copied ? "Copied" : "Copy link"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({ g }: { g: MockGroceries }) {
  return (
    <AlertDialog open={g.deleteOpen} onOpenChange={g.setDeleteOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this grocery list?</AlertDialogTitle>
          <AlertDialogDescription>
            The meal plan stays. You can generate a new list from it at any time.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => toast("Prototype: list would be deleted")}>Delete list</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function MockGroceryDialogs({ g }: { g: MockGroceries }) {
  return (
    <>
      <LayoutDialog g={g} />
      <ShareDialog g={g} />
      <DeleteDialog g={g} />
    </>
  );
}
