"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Carrot, Check, Pencil, Plus, SearchX, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { addIngredientToListAction, addShoppingItemToListAction, deleteIngredientListAction, removeIngredientFromListAction, removeShoppingItemFromListAction, renameIngredientListAction } from "@/actions/ingredient-list-actions";
import { useReportSaving } from "@/components/context/topbar-context";
import type { GroceriesEditCategoryOption, GroceriesEditIngredientOption, GroceriesEditShoppingItemOption } from "@/components/groceries/groceries-edit-types";
import { SavedListNameDialog } from "@/components/groceries/library/saved-list-name-dialog";
import { EmptyState } from "@/components/empty-state";
import { IngredientIcon } from "@/components/ingredient-icon";
import { TaskPanel, TaskPanelSection } from "@/components/task-panel";
import { TopbarConfigController } from "@/components/topbar-config";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { IconSearchInput } from "@/components/icon-search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ROUTES } from "@/lib/constants";
import type { IngredientListWithItems } from "@/lib/db/ingredient-lists";
import { matchesGroceryName } from "@/lib/groceries/list-filters";
import { formatIngredientDescription } from "@/lib/ingredients/format";
import { cn } from "@/lib/utils";

type Item = { key: string; id: string; kind: "ingredient" | "shopping-item"; name: string; descriptor: string | null; brand: string | null; icon: string | null; categoryId: string | null };

export function SavedListDetail({ list, ingredients, shoppingItems, categories }: { list: IngredientListWithItems; ingredients: GroceriesEditIngredientOption[]; shoppingItems: GroceriesEditShoppingItemOption[]; categories: GroceriesEditCategoryOption[] }) {
  return <SavedListDetailContent key={list.id} list={list} ingredients={ingredients} shoppingItems={shoppingItems} categories={categories} />;
}

function SavedListDetailContent({ list, ingredients, shoppingItems, categories }: { list: IngredientListWithItems; ingredients: GroceriesEditIngredientOption[]; shoppingItems: GroceriesEditShoppingItemOption[]; categories: GroceriesEditCategoryOption[] }) {
  const router = useRouter();
  const [previousItems, setPreviousItems] = useState(list.items);
  const [overrides, setOverrides] = useState<Map<string, { selected: boolean; pending: boolean }>>(() => new Map());
  const serverSelected = new Set(list.items.flatMap((item) => item.ingredientId ? [`ingredient:${item.ingredientId}`] : item.shoppingItemId ? [`shopping-item:${item.shoppingItemId}`] : []));
  let currentOverrides = overrides;
  if (previousItems !== list.items) {
    currentOverrides = new Map([...overrides].filter(([key, value]) => value.pending || value.selected !== serverSelected.has(key)));
    setPreviousItems(list.items);
    setOverrides(currentOverrides);
  }
  const selected = new Set(serverSelected);
  const pending = new Set<string>();
  for (const [key, value] of currentOverrides) {
    if (value.selected) selected.add(key); else selected.delete(key);
    if (value.pending) pending.add(key);
  }
  const [panelOpen, setPanelOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [browseQuery, setBrowseQuery] = useState("");
  const [browseCategory, setBrowseCategory] = useState("");
  useReportSaving("saved-list-detail", pending.size > 0 || deleting);

  const openPanel = useCallback(() => setPanelOpen(true), []);
  const openRename = useCallback(() => setRenameOpen(true), []);
  const openDelete = useCallback(() => setDeleteOpen(true), []);
  const config = useMemo(() => ({
    title: list.name, autosave: true,
    back: { label: "Saved lists", href: ROUTES.savedLists },
    breadcrumbs: [{ label: "Groceries", href: ROUTES.groceriesCurrent }, { label: "Saved lists", href: ROUTES.savedLists }, { label: list.name }],
    actions: [{ id: "add-items", label: "Add items", onClick: openPanel, variant: "outline" as const, size: "default" as const, icon: <Plus /> }],
    overflowMenu: { ariaLabel: "Saved list actions", items: [{ id: "rename", label: "Rename list", icon: <Pencil />, onSelect: openRename }, { id: "delete", label: "Delete list", icon: <Trash2 />, destructive: true, onSelect: openDelete }] },
  }), [list.name, openPanel, openRename, openDelete]);

  const items: Item[] = [
    ...ingredients.map((item): Item => ({ key: `ingredient:${item.id}`, id: item.id, kind: "ingredient", name: item.name, descriptor: item.descriptor, brand: item.brand, icon: item.icon, categoryId: item.categoryId })),
    ...shoppingItems.map((item): Item => ({ key: `shopping-item:${item.id}`, id: item.id, kind: "shopping-item", name: item.name, descriptor: item.descriptor, brand: item.brand, icon: item.icon, categoryId: item.categoryId })),
  ];
  // Retain existing list entries even if they are no longer returned by catalog browsing.
  const known = new Set(items.map((item) => item.key));
  for (const row of list.items) {
    const source = row.ingredient ?? row.shoppingItem;
    const kind = row.ingredient ? "ingredient" : "shopping-item";
    if (source && !known.has(`${kind}:${source.id}`)) items.push({ key: `${kind}:${source.id}`, id: source.id, kind, name: source.name, descriptor: source.descriptor, brand: source.brand, icon: source.icon, categoryId: source.categoryId });
  }
  const toggle = async (item: Item) => {
    if (pending.has(item.key)) return;
    const wasSelected = selected.has(item.key);
    const previousOverride = currentOverrides.get(item.key);
    setOverrides((prev) => new Map(prev).set(item.key, { selected: !wasSelected, pending: true }));
    try {
      const result = item.kind === "ingredient"
        ? await (wasSelected ? removeIngredientFromListAction : addIngredientToListAction)({ listId: list.id, ingredientId: item.id })
        : await (wasSelected ? removeShoppingItemFromListAction : addShoppingItemToListAction)({ listId: list.id, shoppingItemId: item.id });
      if (result.type === "error") throw new Error(result.message);
      setOverrides((prev) => new Map(prev).set(item.key, { selected: !wasSelected, pending: false }));
      router.refresh();
    } catch (error) {
      setOverrides((prev) => { const next = new Map(prev); if (previousOverride) next.set(item.key, previousOverride); else next.delete(item.key); return next; });
      toast.error(error instanceof Error ? error.message : "Couldn't update list. Try again.");
    }
  };

  const renderItems = (browse: boolean) => {
    const activeCategory = browse ? browseCategory : category;
    const activeQuery = browse ? browseQuery : query;
    const filtered = items.filter((item) => (browse || selected.has(item.key)) && (!activeCategory || item.categoryId === activeCategory) && matchesGroceryName(item.name, activeQuery));
    if (!filtered.length) {
      if (!browse && selected.size === 0 && !activeQuery && !activeCategory) {
        return <EmptyState size="page" icon={Carrot} title="No items in this list" description="Add ingredients and shopping items you buy together." action={<Button type="button" onClick={openPanel}>Add items</Button>} />;
      }
      return <EmptyState size={browse ? "section" : "page"} icon={SearchX} title="No items match these filters" description="Try changing or clearing them." action={<Button type="button" variant="outline" onClick={() => { if (browse) { setBrowseQuery(""); setBrowseCategory(""); } else { setQuery(""); setCategory(""); } }}>Clear filters</Button>} />;
    }
    const categoryIds = new Set(categories.map((group) => group.id));
    return <div className="space-y-6">{[...categories, { id: null, name: "Uncategorized" }].map((group) => {
      const rows = filtered.filter((item) => group.id === null ? item.categoryId === null || !categoryIds.has(item.categoryId) : item.categoryId === group.id).sort((a, b) => a.name.localeCompare(b.name));
      if (!rows.length) return null;
      return (
        <section key={group.id ?? "uncategorized"} className="flex flex-col gap-item">
          <h2 className="type-label text-muted-foreground">{group.name} ({rows.length})</h2>
          <ul className="flex flex-col gap-item">
            {rows.map((item) => {
              const inList = selected.has(item.key);
              const label = `${inList ? "Remove" : "Add"} ${item.name} ${inList ? "from" : "to"} list`;
              const description = formatIngredientDescription(item.descriptor, item.brand);
              const headerSpacing = description ? "min-h-14 py-comfort" : "min-h-12 py-1";
              return browse ? (
                <li key={item.key}>
                  <button
                    type="button"
                    aria-label={label}
                    aria-pressed={inList}
                    disabled={pending.has(item.key)}
                    onClick={() => void toggle(item)}
                    data-in={inList}
                    className={cn("flex w-full flex-wrap items-center gap-comfort rounded-md border border-border bg-card px-comfort text-left outline-none transition-colors hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 data-[in=true]:bg-accent", headerSpacing)}
                  >
                    <span className="flex min-w-0 flex-1 basis-40 items-center gap-comfort">
                      <span className="flex size-10 shrink-0 items-center justify-center">
                        <IngredientIcon icon={item.icon} name="" size={28} />
                      </span>
                      <span className="min-w-0 flex-1 space-y-0.5 wrap-anywhere">
                        <span className="block type-title text-foreground">{item.name}</span>
                        {description && <span className="block type-body text-muted-foreground">{description}</span>}
                      </span>
                    </span>
                    <span aria-hidden data-in={inList} className="ml-auto flex size-8 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground data-[in=true]:border-primary data-[in=true]:bg-primary data-[in=true]:text-primary-foreground">
                      {inList ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
                    </span>
                  </button>
                </li>
              ) : (
                <li key={item.key} className={cn("group/row flex flex-wrap items-center gap-comfort rounded-md border border-border bg-card px-comfort transition-colors hover:bg-muted/40 focus-within:bg-muted/40", headerSpacing)}>
                  <div className="flex min-w-0 flex-1 basis-40 items-center gap-comfort">
                    <div className="flex size-10 shrink-0 items-center justify-center">
                      <IngredientIcon icon={item.icon} name={item.name} size={28} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5 wrap-anywhere">
                      <p className="type-title">{item.name}</p>
                      {description && <p className="type-body text-muted-foreground">{description}</p>}
                    </div>
                  </div>
                  <div className="ml-auto flex shrink-0 items-center opacity-0 pointer-events-none transition-opacity duration-150 max-md:opacity-100 max-md:pointer-events-auto group-hover/row:opacity-100 group-hover/row:pointer-events-auto group-focus-within/row:opacity-100 group-focus-within/row:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto">
                    <Button type="button" variant="outline" size="icon-sm" aria-label={label} title="Remove from list" disabled={pending.has(item.key)} onClick={() => void toggle(item)}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      );
    })}</div>;
  };
  const filters = (browse: boolean) => <div className={browse ? "flex gap-item pt-1 pb-4" : "grid grid-cols-2 gap-item pt-1 pb-4 md:flex"}><Select value={browse ? browseCategory : category} onValueChange={browse ? setBrowseCategory : setCategory}><SelectTrigger aria-label="Category" className={browse ? "w-1/2" : "w-full min-w-0 md:w-72"}><SelectValue placeholder="Category" /></SelectTrigger><SelectContent>{(() => { const available = categories.filter((group) => items.some((item) => item.categoryId === group.id && (browse || selected.has(item.key)))); return available.length ? available.map((group) => <SelectItem key={group.id} value={group.id}>{group.name}</SelectItem>) : <p role="status" className="type-caption px-2 py-1.5 text-muted-foreground">No categories yet. Add items to see categories.</p>; })()}</SelectContent></Select><IconSearchInput aria-label="Search items" placeholder="Search items" value={browse ? browseQuery : query} onValueChange={browse ? setBrowseQuery : setQuery} className={browse ? "min-w-0 flex-1" : "min-w-0 md:w-72"} /></div>;

  return <div className="page-container"><TopbarConfigController config={config} />{filters(false)}{renderItems(false)}
    <TaskPanel open={panelOpen} onOpenChange={setPanelOpen} title="Browse items" description="Add or remove items from this list." footer={<div className="flex items-center justify-between gap-item"><span className="type-body">{selected.size} in this list</span><Button type="button" onClick={() => setPanelOpen(false)}>Done</Button></div>}><TaskPanelSection>{filters(true)}{renderItems(true)}</TaskPanelSection></TaskPanel>
    <SavedListNameDialog open={renameOpen} onOpenChange={setRenameOpen} title="Rename list" initialName={list.name} onSubmit={async (name) => { const result = await renameIngredientListAction({ listId: list.id, name }); if (result.type === "error") return result.message; setRenameOpen(false); router.refresh(); }} />
    <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete list?</AlertDialogTitle><AlertDialogDescription>This permanently deletes {list.name} and its items from your saved lists.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel><AlertDialogAction disabled={deleting} onClick={async (event) => { event.preventDefault(); setDeleting(true); try { const result = await deleteIngredientListAction({ listId: list.id }); if (result.type === "error") { toast.error(result.message); return; } router.push(ROUTES.savedLists); router.refresh(); } catch { toast.error("Couldn't delete list. Try again."); } finally { setDeleting(false); } }}>Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}
