"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import type { getShoppingListById } from "@/lib/db/shopping-list";
import { GroceriesAllDoneState } from "@/components/groceries/groceries-all-done-state";
import { GroceriesPersistedItemRow } from "@/components/groceries/groceries-persisted-item-row";
import { GroceriesShowCompletedSwitch } from "@/components/groceries/groceries-show-completed-switch";
import { GroceriesViewLayoutControls } from "@/components/groceries/groceries-view-layout-controls";
import type { GroceriesLayoutSwitcherPreset } from "@/components/groceries/groceries-layout-switcher";
import { useGroceriesLayoutSync } from "@/components/groceries/use-groceries-layout-sync";
import { matchesGroceryFilters } from "@/lib/groceries/list-filters";
import { IconSearchInput } from "@/components/icon-search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type GroceriesPersistedListModel = NonNullable<
  Awaited<ReturnType<typeof getShoppingListById>>
>;

type GroceriesPersistedListItem = GroceriesPersistedListModel["items"][number];

// Slightly longer than the row transition so collapse finishes before unmount.
const EXIT_ANIMATION_MS = 220;

type GroceriesPersistedListProps = {
  list: GroceriesPersistedListModel;
  shareToken?: string;
  /** When provided, parent owns layout pending state (view shell). */
  isLayoutPending?: boolean;
  beginLayoutSync?: () => void;
  completeLayoutSync?: () => Promise<void>;
  cancelLayoutSync?: () => void;
  /** Optimistic overrides from parent during dialog save/create/delete. */
  layoutPresets?: GroceriesLayoutSwitcherPreset[];
  activeLayoutPresetId?: string | null;
  onAddLayout?: () => void;
  onEditLayout?: () => void;
};

/** Read-only groceries list from persisted `ShoppingList` rows (grouped by ingredient category). */
export function GroceriesPersistedList({
  list,
  shareToken,
  isLayoutPending: isLayoutPendingProp,
  beginLayoutSync: beginLayoutSyncProp,
  completeLayoutSync: completeLayoutSyncProp,
  cancelLayoutSync: cancelLayoutSyncProp,
  layoutPresets: layoutPresetsProp,
  activeLayoutPresetId: activeLayoutPresetIdProp,
  onAddLayout,
  onEditLayout,
}: GroceriesPersistedListProps) {
  const internalLayoutSync = useGroceriesLayoutSync(list);
  const beginLayoutSync = beginLayoutSyncProp ?? internalLayoutSync.beginLayoutSync;
  const completeLayoutSync =
    completeLayoutSyncProp ?? internalLayoutSync.completeLayoutSync;
  const cancelLayoutSync = cancelLayoutSyncProp ?? internalLayoutSync.cancelLayoutSync;
  const isLayoutPending = isLayoutPendingProp ?? internalLayoutSync.isLayoutSyncPending;
  const { plan, items } = list;

  // Session-only: default hides bought items; no localStorage.
  const [showCompleted, setShowCompleted] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [query, setQuery] = useState("");
  const [purchasedOverrides, setPurchasedOverrides] = useState<
    Record<string, boolean>
  >({});
  const [exitingIds, setExitingIds] = useState<Set<string>>(() => new Set());
  const [exitAnimatingIds, setExitAnimatingIds] = useState<Set<string>>(
    () => new Set(),
  );
  const exitTimeoutsRef = useRef<Map<string, number>>(new Map());

  const layoutPresets =
    layoutPresetsProp ??
    list.layoutPresets.map((preset) => ({
      id: preset.id,
      name: preset.name,
      isBuiltIn: preset.isBuiltIn,
    }));
  const activeLayoutPresetId = activeLayoutPresetIdProp ?? list.activeLayoutPresetId;

  const isPurchased = useCallback(
    (row: GroceriesPersistedListItem) =>
      purchasedOverrides[row.id] ?? row.purchased,
    [purchasedOverrides],
  );

  const clearExitTimeout = useCallback((itemId: string) => {
    const timeoutId = exitTimeoutsRef.current.get(itemId);
    if (timeoutId != null) {
      window.clearTimeout(timeoutId);
      exitTimeoutsRef.current.delete(itemId);
    }
  }, []);

  const finishExit = useCallback((itemId: string) => {
    setExitingIds((prev) => {
      if (!prev.has(itemId)) return prev;
      const next = new Set(prev);
      next.delete(itemId);
      return next;
    });
    setExitAnimatingIds((prev) => {
      if (!prev.has(itemId)) return prev;
      const next = new Set(prev);
      next.delete(itemId);
      return next;
    });
  }, []);

  const scheduleExit = useCallback(
    (itemId: string) => {
      clearExitTimeout(itemId);
      setExitingIds((prev) => {
        if (prev.has(itemId)) return prev;
        const next = new Set(prev);
        next.add(itemId);
        return next;
      });
      setExitAnimatingIds((prev) => {
        if (prev.has(itemId)) return prev;
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });

      // One frame at full opacity, then fade out.
      window.requestAnimationFrame(() => {
        setExitAnimatingIds((prev) => {
          if (prev.has(itemId)) return prev;
          const next = new Set(prev);
          next.add(itemId);
          return next;
        });
      });

      const timeoutId = window.setTimeout(() => {
        exitTimeoutsRef.current.delete(itemId);
        finishExit(itemId);
      }, EXIT_ANIMATION_MS);

      exitTimeoutsRef.current.set(itemId, timeoutId);
    },
    [clearExitTimeout, finishExit],
  );

  const cancelAllExits = useCallback(() => {
    for (const itemId of exitTimeoutsRef.current.keys()) {
      clearExitTimeout(itemId);
    }
    setExitingIds(new Set());
    setExitAnimatingIds(new Set());
  }, [clearExitTimeout]);

  const onPurchasedChange = useCallback(
    (itemId: string, purchased: boolean) => {
      setPurchasedOverrides((prev) => ({ ...prev, [itemId]: purchased }));

      if (purchased && !showCompleted && !query.trim()) {
        scheduleExit(itemId);
        return;
      }

      clearExitTimeout(itemId);
      finishExit(itemId);
    },
    [clearExitTimeout, finishExit, scheduleExit, showCompleted, query],
  );

  const handleShowCompletedChange = useCallback(
    (checked: boolean) => {
      setShowCompleted(checked);
      if (checked || query.trim()) {
        cancelAllExits();
        return;
      }

      for (const item of items) {
        if (isPurchased(item)) {
          scheduleExit(item.id);
        }
      }
    },
    [cancelAllExits, isPurchased, items, query, scheduleExit],
  );

  useEffect(() => {
    const timeouts = exitTimeoutsRef.current;
    return () => {
      for (const timeoutId of timeouts.values()) {
        window.clearTimeout(timeoutId);
      }
      timeouts.clear();
    };
  }, []);

  const isRenderable = useCallback(
    (row: GroceriesPersistedListItem) =>
      matchesGroceryFilters(
        { ...row, purchased: isPurchased(row) && !exitingIds.has(row.id) },
        { categoryId, query, showBought: showCompleted },
      ),
    [categoryId, exitingIds, isPurchased, query, showCompleted],
  );

  const sections = useMemo(() => {
    const next: { title: string; rows: GroceriesPersistedListItem[] }[] = [];
    for (const item of items) {
      if (!isRenderable(item)) continue;
      const title = item.category.name;
      const last = next[next.length - 1];
      if (!last || last.title !== title) {
        next.push({ title, rows: [item] });
      } else {
        last.rows.push(item);
      }
    }
    return next;
  }, [isRenderable, items]);

  const showAllDone = useMemo(() => {
    if (showCompleted || categoryId || query.trim()) return false;
    const hasPurchased = items.some((item) => isPurchased(item));
    const hasRenderable = items.some((item) => isRenderable(item));
    return hasPurchased && !hasRenderable;
  }, [categoryId, isPurchased, isRenderable, items, query, showCompleted]);

  const categories = Array.from(new Map(items.map((item) => [item.category.id, item.category])).values());
  const boughtCount = items.filter(isPurchased).length;
  const noMatches = (Boolean(categoryId) || Boolean(query.trim())) && sections.length === 0;

  return (
    <div className="data-[pending=true]:animate-pulse" data-pending={isLayoutPending}>
      <header className="grid grid-cols-2 items-center gap-item pt-1 pb-4 md:flex">
        <div className="col-span-2 min-w-0 md:col-span-1">
            <GroceriesViewLayoutControls
              planId={plan.id}
              shareToken={shareToken}
              presets={layoutPresets}
              activePresetId={activeLayoutPresetId}
              isLayoutPending={isLayoutPending}
              beginLayoutSync={beginLayoutSync}
              completeLayoutSync={completeLayoutSync}
              cancelLayoutSync={cancelLayoutSync}
              onAddLayout={onAddLayout}
              onEditLayout={onEditLayout}
            />
        </div>
        <Select value={categoryId} onValueChange={(value) => setCategoryId(value === "all-categories" ? "" : value)}>
          <SelectTrigger aria-label="Category" className="w-full min-w-0 md:w-72">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent position="popper" align="start">
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <IconSearchInput aria-label="Search items" placeholder="Search items" value={query} onValueChange={(next) => {
          setQuery(next);
          if (next.trim()) cancelAllExits();
        }} className="min-w-0 md:w-72" />
        <div className="col-span-2 pt-1 md:col-span-1 md:ml-auto md:pt-0">
        <GroceriesShowCompletedSwitch
          checked={showCompleted}
          count={boughtCount}
          onCheckedChange={handleShowCompletedChange}
        />
        </div>
      </header>

      <div className="space-y-6">
        {showAllDone ? <GroceriesAllDoneState onShowBought={() => handleShowCompletedChange(true)} /> : null}
        {noMatches ? (
          <EmptyState
            size="section"
            icon={SearchX}
            title="No items match these filters"
            description="Try changing or clearing your filters."
            action={
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCategoryId("");
                  setQuery("");
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : null}
        {sections.map((section) => (
          <section key={section.title} className="space-y-item">
            <h2 className="type-label text-muted-foreground">
              {section.title} ({section.rows.length})
            </h2>
            {/* Row spacing lives on each <li> so exit animation can collapse margin too. */}
            <ul className="flex flex-col">
              {section.rows.map((row) => (
                <GroceriesPersistedItemRow
                  key={row.id}
                  row={{ ...row, purchased: isPurchased(row) }}
                  shareToken={shareToken}
                  showCompleted={showCompleted || Boolean(query.trim())}
                  isAnimatingOut={exitAnimatingIds.has(row.id)}
                  onPurchasedChange={onPurchasedChange}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
