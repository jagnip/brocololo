"use client";

import type { RefObject } from "react";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  addIngredientToListAction,
  addShoppingItemToListAction,
  createIngredientListAction,
  deleteIngredientListAction,
  removeIngredientFromListAction,
  removeShoppingItemFromListAction,
  renameIngredientListAction,
} from "@/actions/ingredient-list-actions";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SearchableSelect,
  type SearchableSelectOption,
} from "@/components/ui/searchable-select";
import {
  buildIngredientSearchSourceMap,
  ingredientsToSearchableSelectOptions,
  renderIngredientSearchDropdownLabel,
  renderIngredientSearchIcon,
  renderIngredientSearchTriggerLabel,
  type IngredientSearchSelectSource,
} from "@/components/ingredients/ingredient-searchable-select-labels";
import type {
  GroceriesEditCategoryOption,
  GroceriesEditIngredientOption,
  GroceriesEditShoppingItemOption,
} from "@/components/groceries/groceries-edit-types";
import { SavedListsTopbar } from "@/components/groceries/library/saved-lists-topbar";
import { shoppingItemsToSearchSources } from "@/components/groceries/shopping-item-search-sources";
import type { IngredientListWithItems } from "@/lib/db/ingredient-lists";
import { GroceriesEditLibraryListDialog } from "@/components/groceries/library/groceries-edit-library-list-dialog";
import { GroceriesEditLibraryRow } from "@/components/groceries/library/groceries-edit-library-row";
import { useReportSaving } from "@/components/context/topbar-context";
import { cn } from "@/lib/utils";

export type GroceriesEditLibraryPanelChrome = "sidebar" | "embedded" | "page";

export type GroceriesEditLibraryPanelProps = {
  lists: IngredientListWithItems[];
  ingredients: GroceriesEditIngredientOption[];
  shoppingItems?: GroceriesEditShoppingItemOption[];
  categories: GroceriesEditCategoryOption[];
  onAddIngredientToGroceries?: (sourceId: string) => void;
  onEditIngredientRequested?: (ingredientId: string) => void;
  className?: string;
  /** When false, the shell owns the Lists title / create button (accordion header). */
  showHeader?: boolean;
  /** Page chrome renders grocery-style category sections; embedded is used inside the editor shell. */
  chrome?: GroceriesEditLibraryPanelChrome;
  /** Shell wires the accordion create button to open the create-list dialog. */
  createListOpenerRef?: RefObject<(() => void) | null>;
};

// Local mirror of the active list's ingredient ids so add/remove feel instant.
// We keep ids in a Set keyed by listId so switching between lists doesn't lose
// pending optimistic state for either side.
type OptimisticByList = Map<string, Set<string>>;

function buildOptimisticState(lists: IngredientListWithItems[]): OptimisticByList {
  const map: OptimisticByList = new Map();
  for (const list of lists) {
    map.set(
      list.id,
      new Set(
        list.items.flatMap((item) =>
          item.ingredientId
            ? [`ingredient:${item.ingredientId}`]
            : item.shoppingItemId
              ? [`shopping-item:${item.shoppingItemId}`]
              : [],
        ),
      ),
    );
  }
  return map;
}

export function GroceriesEditLibraryPanel({
  lists,
  ingredients,
  shoppingItems = [],
  categories,
  onAddIngredientToGroceries,
  onEditIngredientRequested,
  className,
  showHeader = true,
  chrome = "sidebar",
  createListOpenerRef,
}: GroceriesEditLibraryPanelProps) {
  const [isSavingList, startTransition] = useTransition();
  useReportSaving("saved-lists", isSavingList);
  const [activeListId, setActiveListId] = useState<string | null>(
    lists[0]?.id ?? null,
  );
  const [optimisticByList, setOptimisticByList] = useState<OptimisticByList>(() =>
    buildOptimisticState(lists),
  );
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  useEffect(() => {
    if (!createListOpenerRef) return;
    createListOpenerRef.current = () => setCreateDialogOpen(true);
    return () => {
      createListOpenerRef.current = null;
    };
  }, [createListOpenerRef]);

  // Whenever the server-fetched lists change (after revalidatePath), reset the
  // optimistic mirror and make sure the active list still exists. If the
  // current active list was deleted, fall back to the first remaining list.
  useEffect(() => {
    setOptimisticByList(buildOptimisticState(lists));
    setActiveListId((prev) => {
      if (prev && lists.some((list) => list.id === prev)) return prev;
      return lists[0]?.id ?? null;
    });
  }, [lists]);

  // Stable openers keep the Saved lists top bar config from re-registering each render.
  const openCreateDialog = useCallback(() => setCreateDialogOpen(true), []);
  const openRenameDialog = useCallback(() => setRenameDialogOpen(true), []);
  const openDeleteDialog = useCallback(() => setDeleteDialogOpen(true), []);

  const activeList = useMemo(
    () => lists.find((list) => list.id === activeListId) ?? null,
    [lists, activeListId],
  );
  const activeIngredientIds = useMemo(
    () => optimisticByList.get(activeListId ?? "") ?? new Set<string>(),
    [optimisticByList, activeListId],
  );

  // Quick lookup so we can hydrate optimistic ingredient ids back to full
  // ingredient records (with category, descriptor, etc.) for rendering.
  const ingredientById = useMemo(
    () => new Map(ingredients.map((ingredient) => [ingredient.id, ingredient])),
    [ingredients],
  );
  const shoppingItemById = useMemo(
    () => new Map(shoppingItems.map((item) => [item.id, item])),
    [shoppingItems],
  );

  // SearchableSelect options for the "search and add" combobox (whole DB).
  const ingredientSearchOptions = useMemo<SearchableSelectOption[]>(
    () =>
      ingredientsToSearchableSelectOptions(
        ingredients.map((ingredient) => ({
          id: ingredient.id,
          slug: ingredient.slug,
          name: ingredient.name,
          brand: ingredient.brand,
          descriptor: ingredient.descriptor,
          icon: ingredient.icon,
          category: ingredient.category,
        })),
      ).concat(
        ingredientsToSearchableSelectOptions(shoppingItemsToSearchSources(shoppingItems)),
      ),
    [ingredients, shoppingItems],
  );
  const ingredientLabelLookup = useMemo(
    () =>
      buildIngredientSearchSourceMap(
        ingredients.map((ingredient): IngredientSearchSelectSource => ({
          id: ingredient.id,
          slug: ingredient.slug,
          name: ingredient.name,
          brand: ingredient.brand,
          descriptor: ingredient.descriptor,
          icon: ingredient.icon,
          category: ingredient.category,
        })).concat(shoppingItemsToSearchSources(shoppingItems)),
      ),
    [ingredients, shoppingItems],
  );

  // Group the active list's ingredients by category. We always iterate
  // `categories` (sorted by sortOrder) so the panel order matches the main
  // grocery list, and we hide categories that have no items in this list.
  const groupedActiveItems = useMemo(() => {
    if (!activeList) return [];
    const ingredientsInList = [...activeIngredientIds]
      .map((sourceId) => {
        if (sourceId.startsWith("shopping-item:")) {
          const item = shoppingItemById.get(sourceId.slice("shopping-item:".length));
          return item ? { ...item, sourceId, slug: "" } : undefined;
        }
        const ingredient = ingredientById.get(sourceId.slice("ingredient:".length));
        return ingredient ? { ...ingredient, sourceId } : undefined;
      })
      .filter(
        (ingredient): ingredient is (GroceriesEditIngredientOption | GroceriesEditShoppingItemOption) & { sourceId: string; slug: string } =>
          Boolean(ingredient),
      );
    return categories
      .map((category) => ({
        categoryId: category.id,
        categoryName: category.name,
        items: ingredientsInList
          .filter((ingredient) => ingredient.category?.id === category.id)
          .sort((a, b) => a.name.localeCompare(b.name)),
      }))
      .filter((section) => section.items.length > 0);
  }, [activeList, activeIngredientIds, categories, ingredientById, shoppingItemById]);

  // ---------- mutation handlers ----------

  const handleCreateList = useCallback(
    async (name: string) => {
      const result = await createIngredientListAction({ name });
      if (result.type === "error") {
        toast.error(result.message);
        return;
      }
      toast.success(`Created list "${name}".`);
      setCreateDialogOpen(false);
      // Pre-select the new list once revalidation lands. We can't read the
      // new id from `lists` synchronously, so the activeListId update is
      // handled by the props-sync useEffect once the new list arrives.
      setActiveListId(result.listId);
    },
    [],
  );

  const handleRenameList = useCallback(
    async (name: string) => {
      if (!activeList) return;
      const result = await renameIngredientListAction({
        listId: activeList.id,
        name,
      });
      if (result.type === "error") {
        toast.error(result.message);
        return;
      }
      toast.success(`Renamed list to "${name}".`);
      setRenameDialogOpen(false);
    },
    [activeList],
  );

  const handleDeleteList = useCallback(() => {
    if (!activeList) return;
    const deletedName = activeList.name;
    startTransition(async () => {
      const result = await deleteIngredientListAction({
        listId: activeList.id,
      });
      if (result.type === "error") {
        toast.error(result.message);
        return;
      }
      toast.success(`Deleted list "${deletedName}".`);
      setDeleteDialogOpen(false);
    });
  }, [activeList, startTransition]);

  const handleAddIngredientToList = useCallback(
    (sourceId: string) => {
      if (!activeList) return;
      const listId = activeList.id;
      // Optimistic add. Roll back on error so the UI matches the server.
      setOptimisticByList((prev) => {
        const next = new Map(prev);
        const ids = new Set(next.get(listId) ?? new Set<string>());
        ids.add(sourceId);
        next.set(listId, ids);
        return next;
      });

      startTransition(async () => {
        const result = sourceId.startsWith("shopping-item:")
          ? await addShoppingItemToListAction({ listId, shoppingItemId: sourceId.slice("shopping-item:".length) })
          : await addIngredientToListAction({ listId, ingredientId: sourceId.slice("ingredient:".length) });
        if (result.type === "error") {
          toast.error(result.message);
          setOptimisticByList((prev) => {
            const next = new Map(prev);
            const ids = new Set(next.get(listId) ?? new Set<string>());
            ids.delete(sourceId);
            next.set(listId, ids);
            return next;
          });
        }
      });
    },
    [activeList, startTransition],
  );

  const handleRemoveIngredientFromList = useCallback(
    (sourceId: string) => {
      if (!activeList) return;
      const listId = activeList.id;
      // Optimistic remove. Restore on error.
      setOptimisticByList((prev) => {
        const next = new Map(prev);
        const ids = new Set(next.get(listId) ?? new Set<string>());
        ids.delete(sourceId);
        next.set(listId, ids);
        return next;
      });

      startTransition(async () => {
        const result = sourceId.startsWith("shopping-item:")
          ? await removeShoppingItemFromListAction({ listId, shoppingItemId: sourceId.slice("shopping-item:".length) })
          : await removeIngredientFromListAction({ listId, ingredientId: sourceId.slice("ingredient:".length) });
        if (result.type === "error") {
          toast.error(result.message);
          setOptimisticByList((prev) => {
            const next = new Map(prev);
            const ids = new Set(next.get(listId) ?? new Set<string>());
            ids.add(sourceId);
            next.set(listId, ids);
            return next;
          });
        }
      });
    },
    [activeList, startTransition],
  );

  // ---------- rendering ----------

  const panelLabel = "Ingredient lists library";
  const isPageChrome = chrome === "page";
  const panelBody = (
    <div className={cn("flex flex-col gap-4", !isPageChrome && "lg:min-h-0 lg:flex-1")}>
        {showHeader && !isPageChrome ? (
          <div className="flex items-center justify-between gap-2">
            <h2 className="type-label text-muted-foreground">Lists</h2>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8"
              aria-label="Create new list"
              onClick={() => setCreateDialogOpen(true)}
            >
              <Plus className="size-4" aria-hidden />
            </Button>
          </div>
        ) : null}

        {lists.length === 0 ? (
          // Empty-library state: nudge the user to create their first list.
          <div className="rounded-lg border border-dashed border-border bg-card p-4 text-center">
            <p className="type-title">No lists yet</p>
            <p className="mt-1 type-caption text-muted-foreground">
              Create a list to save ingredients you add often.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => setCreateDialogOpen(true)}
            >
              <Plus className="mr-1.5 h-4 w-4" aria-hidden />
              Create your first list
            </Button>
          </div>
        ) : (
          <>
            {/* Switcher + active-list management buttons. Page chrome moves these to the top bar. */}
            {/* Page chrome: list picker only (rename/delete/add live in the top bar). */}
            {isPageChrome && lists.length > 1 ? (
              <Select
                value={activeListId ?? undefined}
                onValueChange={(value) => setActiveListId(value)}
                allowInlineClear={false}
              >
                <SelectTrigger aria-label="Saved list" className="w-full min-w-0 lg:w-96">
                  <SelectValue placeholder="Select a list" />
                </SelectTrigger>
                <SelectContent>
                  {lists.map((list) => (
                    <SelectItem key={list.id} value={list.id}>
                      {list.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            {!isPageChrome ? (
            <div className="flex items-center gap-2">
              <Select
                value={activeListId ?? undefined}
                onValueChange={(value) => setActiveListId(value)}
                allowInlineClear={false}
              >
                <SelectTrigger className={cn("min-w-0 flex-1", isPageChrome && "lg:w-96 lg:flex-none")}>
                  <SelectValue placeholder="Select a list" />
                </SelectTrigger>
                <SelectContent>
                  {lists.map((list) => (
                    <SelectItem key={list.id} value={list.id}>
                      {list.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-9 w-9 shrink-0"
                aria-label="Rename list"
                disabled={!activeList}
                onClick={() => setRenameDialogOpen(true)}
              >
                <Pencil className="h-4 w-4" aria-hidden />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                aria-label="Delete list"
                disabled={!activeList}
                onClick={() => setDeleteDialogOpen(true)}
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </Button>
              {isPageChrome ? (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  aria-label="Create new list"
                  onClick={() => setCreateDialogOpen(true)}
                >
                  <Plus className="h-4 w-4" aria-hidden />
                </Button>
              ) : null}
            </div>
            ) : null}

            {/* Search-to-add ingredient combobox. Pulls from the entire
                ingredients DB (passed in by the page) and dispatches an
                add-to-list server action when a user picks one. */}
            {/* Fixed width suits the Saved lists page; the side panel fills its column. */}
            <SearchableSelect
              className={cn("w-full", isPageChrome && "lg:w-96")}
              options={ingredientSearchOptions}
              value={null}
              onValueChange={(nextIngredientId) => {
              if (!nextIngredientId) return;
                handleAddIngredientToList(nextIngredientId.startsWith("shopping-item:") ? nextIngredientId : `ingredient:${nextIngredientId}`);
              }}
              placeholder="Add items…"
              searchPlaceholder="Search"
              emptyLabel="No item found."
              allowClear={false}
              disabled={!activeList}
              renderLabel={(option) =>
                renderIngredientSearchDropdownLabel(option, ingredientLabelLookup, {
                  linkable: false,
                })
              }
              renderTriggerLabel={(option) =>
                renderIngredientSearchTriggerLabel(option, ingredientLabelLookup, {
                  linkable: false,
                })
              }
              renderIcon={renderIngredientSearchIcon}
            />

            {/* Body: ingredients in the active list, grouped by category. */}
            <div
              className={cn(
                !isPageChrome &&
                  "lg:min-h-0 lg:flex-1 lg:overflow-x-hidden lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-gutter:stable]",
              )}
              data-testid="ingredient-list-items"
            >
            {groupedActiveItems.length === 0 ? (
              <p className="type-caption text-muted-foreground">
                Add items from the search above to populate this list.
              </p>
            ) : (
              <div className={cn(isPageChrome ? "space-y-8" : "space-y-4")}>
                {groupedActiveItems.map((section) => (
                  <section key={section.categoryId} className={cn(isPageChrome ? "space-y-3" : "space-y-1")}>
                    <h3 className="type-label text-muted-foreground">
                      {section.categoryName}
                    </h3>
                    <ul className={cn(isPageChrome ? "space-y-item" : "divide-y divide-border")}>
                      {section.items.map((ingredient) => (
                        <li
                           key={ingredient.sourceId}
                          className={cn(isPageChrome && "group/row flex min-h-14 flex-col justify-center rounded-lg border bg-card px-3")}
                        >
                          <GroceriesEditLibraryRow
                             ingredientId={ingredient.sourceId}
                            ingredientSlug={ingredient.slug}
                            ingredientName={ingredient.name}
                            ingredientSupermarketUrl={ingredient.supermarketUrl}
                            ingredientDescriptor={ingredient.descriptor}
                            ingredientBrand={ingredient.brand}
                            ingredientIcon={ingredient.icon}
                            pageVariant={isPageChrome}
                            onAddToGroceries={onAddIngredientToGroceries}
                             onEditIngredientRequested={
                               ingredient.sourceId.startsWith("ingredient:")
                                 ? onEditIngredientRequested
                                 : undefined
                             }
                             onRemoveFromList={handleRemoveIngredientFromList}
                          />
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
            </div>
          </>
        )}
    </div>
  );

  const panelDialogs = (
    <>
      {/* Create dialog reuses the shared name dialog with empty `initialName`. */}
      <GroceriesEditLibraryListDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        title="Create list"
        description="Lists let you quickly add ingredients you use often to a grocery list."
        confirmLabel="Create list"
        initialName=""
        onConfirm={handleCreateList}
      />

      {/* Rename dialog seeds the input with the active list's current name. */}
      <GroceriesEditLibraryListDialog
        open={renameDialogOpen}
        onOpenChange={setRenameDialogOpen}
        title="Rename list"
        description="Choose a new name for this list."
        confirmLabel="Rename list"
        initialName={activeList?.name ?? ""}
        onConfirm={handleRenameList}
      />

      {/* Delete uses AlertDialog (destructive) so the confirm step is explicit. */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete list{activeList ? ` "${activeList.name}"` : ""}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes the list and its saved ingredients. Ingredients
              themselves and any rows already in your grocery list are not
              affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteList}>
              Delete list
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );

  if (chrome === "embedded") {
    return (
      <div
        className={cn("min-w-0 lg:flex lg:h-full lg:min-h-0 lg:flex-col", className)}
        aria-label={panelLabel}
      >
        {panelBody}
        {panelDialogs}
      </div>
    );
  }

  if (chrome === "page") {
    return (
      <div className={cn("min-w-0", className)} aria-label={panelLabel}>
        <SavedListsTopbar
          hasActiveList={activeList != null}
          onCreate={openCreateDialog}
          onRename={openRenameDialog}
          onDelete={openDeleteDialog}
        />
        {panelBody}
        {panelDialogs}
      </div>
    );
  }

  return (
    <aside
      className={cn(
        "rounded-xl border bg-card p-4",
        // Sticky right column matches the previous placeholder behavior so
        // long grocery lists don't push the panel out of view.
        "xl:sticky xl:top-16 xl:max-h-[calc(100vh-5rem)] xl:overflow-y-auto",
        className,
      )}
      aria-label={panelLabel}
    >
      {panelBody}
      {panelDialogs}
    </aside>
  );
}
