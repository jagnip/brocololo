"use client";

// PROTOTYPE — local-state Saved lists: list body, name dialog, delete confirm. Delete with /proto.
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { NoMatch } from "./no-match";
import { textMatches } from "./text-match";
import { X } from "lucide-react";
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
import { Button } from "@/components/ui/button";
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
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  buildIngredientSearchSourceMap,
  ingredientsToSearchableSelectOptions,
  renderIngredientSearchDropdownLabel,
  renderIngredientSearchIcon,
  renderIngredientSearchTriggerLabel,
  type IngredientSearchSelectSource,
} from "@/components/ingredients/ingredient-searchable-select-labels";
import { CATALOG_ITEMS, CATEGORIES, SAVED_LIST_FIXTURES, type MockSavedList } from "./mock-data";
import { LIST_ROWS, LIST_SECTION, LIST_SECTIONS, SectionHeading } from "./list-section";

export function useMockSavedLists(initialId?: string | null, fixtureKey = "demo") {
  const fixture = SAVED_LIST_FIXTURES[fixtureKey] ?? SAVED_LIST_FIXTURES.demo;
  const [lists, setLists] = useState<MockSavedList[]>(fixture);
  const [activeId, setActiveId] = useState<string | null>(initialId ?? fixture[0]?.id ?? null);
  const [nameDialog, setNameDialog] = useState<null | "create" | "rename">(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const active = lists.find((l) => l.id === activeId) ?? null;

  const update = (id: string, fn: (l: MockSavedList) => MockSavedList) =>
    setLists((prev) => prev.map((l) => (l.id === id ? fn(l) : l)));

  return {
    lists,
    active,
    activeId,
    setActiveId,
    nameDialog,
    setNameDialog,
    deleteOpen,
    setDeleteOpen,
    addItem: (itemId: string) => active && update(active.id, (l) => ({ ...l, itemIds: [...l.itemIds, itemId] })),
    removeItem: (itemId: string) =>
      active && update(active.id, (l) => ({ ...l, itemIds: l.itemIds.filter((x) => x !== itemId) })),
    rename: (name: string) => active && update(active.id, (l) => ({ ...l, name })),
    create: (name: string) => {
      const id = `list-${Date.now()}`;
      setLists((prev) => [{ id, name, itemIds: [], updated: "Created just now" }, ...prev]);
      setActiveId(id);
      return id;
    },
    remove: () => {
      if (!active) return;
      const rest = lists.filter((l) => l.id !== active.id);
      setLists(rest);
      setActiveId(rest[0]?.id ?? null);
    },
  };
}

export type MockSavedLists = ReturnType<typeof useMockSavedLists>;

export function itemCountLabel(list: MockSavedList) {
  const n = list.itemIds.length;
  return n === 0 ? "Empty" : `${n} ${n === 1 ? "item" : "items"}`;
}

/** Saved list body: add-item search, then rows grouped by grocery category. */
export function MockSavedListBody({
  s,
  query = "",
  categoryId = null,
  controls,
  showPicker = true,
  afterList,
  hideNoMatch = false,
}: {
  s: MockSavedLists;
  query?: string;
  categoryId?: string | null;
  /** Filter controls rendered between the add-items picker and the list. */
  controls?: ReactNode;
  /** The add-items picker at the top (off when a variant adds items another way). */
  showPicker?: boolean;
  /** Rendered after the list, e.g. add suggestions. */
  afterList?: ReactNode;
  /** Suppress the no-match state when `afterList` already answers the search. */
  hideNoMatch?: boolean;
}) {
  const list = s.active;
  // Same option/label/icon helpers as the production Saved lists picker (groceries-edit-library-panel.tsx).
  const sources = useMemo<IngredientSearchSelectSource[]>(
    () =>
      CATALOG_ITEMS.filter((i) => !list?.itemIds.includes(i.id)).map((i) => ({
        id: i.id,
        name: i.name,
        brand: null,
        icon: i.icon,
        category: CATEGORIES.find((c) => c.id === i.categoryId) ?? null,
      })),
    [list],
  );
  const options = useMemo(() => ingredientsToSearchableSelectOptions(sources), [sources]);
  const labelLookup = useMemo(() => buildIngredientSearchSourceMap(sources), [sources]);
  if (!list) return null;

  const groups = CATEGORIES.map((c) => ({
    category: c,
    rows: CATALOG_ITEMS.filter(
      (i) =>
        i.categoryId === c.id &&
        list.itemIds.includes(i.id) &&
        (!categoryId || i.categoryId === categoryId) &&
        textMatches(query, i.name, c.name),
    ),
  })).filter((g) => g.rows.length > 0);
  const filtering = Boolean(query.trim() || categoryId);
  const showControls = list.itemIds.length > 0 && controls;

  return (
    <div>
      {showPicker ? (
        // Filter-bar rhythm (pt-1 pb-4); when filters follow, the picker joins their 8px control gap.
        <div className={showControls ? "pt-1 pb-1" : "pt-1 pb-4"}>
      <SearchableSelect
        className="w-full lg:w-96"
        options={options}
        value={null}
        onValueChange={(next) => next && s.addItem(next)}
        placeholder="Add items…"
        searchPlaceholder="Search"
        emptyLabel="No item found."
        allowClear={false}
        renderLabel={(option) => renderIngredientSearchDropdownLabel(option, labelLookup, { linkable: false })}
        renderTriggerLabel={(option) => renderIngredientSearchTriggerLabel(option, labelLookup, { linkable: false })}
        renderIcon={renderIngredientSearchIcon}
      />
        </div>
      ) : null}
      {showControls ? controls : null}
      {groups.length === 0 && filtering ? (
        hideNoMatch ? null : <NoMatch noun="items" />
      ) : groups.length === 0 ? (
        <p className="type-caption text-muted-foreground">{showPicker ? "Add items from the search above to populate this list." : "This list is empty."}</p>
      ) : (
        <div className={LIST_SECTIONS}>
          {groups.map((g) => (
            <section key={g.category.id} id={`section-${g.category.id}`} data-category-section={g.category.id} className={LIST_SECTION}>
              <SectionHeading name={g.category.name} count={g.rows.length} />
              <ul className={LIST_ROWS}>
                {g.rows.map((row) => (
                  <li key={row.id} className="flex min-h-14 items-center gap-item rounded-md border border-border bg-card p-nest">
                    <IngredientIcon icon={row.icon} name={row.name} size={28} />
                    <span className="min-w-0 flex-1 truncate type-title text-foreground">{row.name}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${row.name} from list`}
                      onClick={() => s.removeItem(row.id)}
                    >
                      <X />
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {afterList}
    </div>
  );
}

export function MockSavedListDialogs({ s, onCreated, onDeleted }: { s: MockSavedLists; onCreated?: (id: string) => void; onDeleted?: () => void }) {
  const [name, setName] = useState("");
  useEffect(() => {
    if (s.nameDialog === "rename") setName(s.active?.name ?? "");
    if (s.nameDialog === "create") setName("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.nameDialog]);

  return (
    <>
      <Dialog open={s.nameDialog !== null} onOpenChange={(open) => !open && s.setNameDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{s.nameDialog === "create" ? "Create list" : "Rename list"}</DialogTitle>
            <DialogDescription>
              {s.nameDialog === "create"
                ? "Lists let you quickly add items you use often to a grocery list."
                : "Choose a new name for this list."}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              const trimmed = name.trim();
              if (!trimmed) return;
              if (s.nameDialog === "create") onCreated?.(s.create(trimmed));
              else s.rename(trimmed);
              s.setNameDialog(null);
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="proto-list-name">Name</Label>
              <Input id="proto-list-name" value={name} placeholder="e.g. Weekly basics" onChange={(e) => setName(e.target.value)} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => s.setNameDialog(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!name.trim()}>
                {s.nameDialog === "create" ? "Create list" : "Rename list"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <AlertDialog open={s.deleteOpen} onOpenChange={s.setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete list{s.active ? ` "${s.active.name}"` : ""}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the list and its saved items. Items already in your grocery list are not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                s.remove();
                onDeleted?.();
              }}
            >
              Delete list
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
