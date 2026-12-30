"use client";

// PROTOTYPE — the three search/category directions, shared by every screen in /proto/list-filters.
import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { GroceriesEditCategoryNav } from "@/components/groceries/groceries-edit-category-nav";
import { IngredientsFilterBar } from "@/components/ingredients/ingredients-filter-bar";
import { SearchInput } from "@/components/search";
import { SegmentedFilterButton, SegmentedFilterGroup } from "@/components/ui/segmented-filter-button";
import { appScrollTo, getAppScrollParent, getAppScrollY } from "@/lib/app-scroll";
import { CATEGORIES } from "../_shared/mock-data";

export type FilterVariant = "select" | "chips" | "jump";

export function useFilterParams() {
  const params = useSearchParams();
  return { query: params.get("q") ?? "", category: params.get("category") };
}

/** Category ids that still have rows, in display order, with their row counts. */
export type CategoryCount = { id: string; name: string; count: number };

export function countByCategory<T extends { categoryId: string }>(rows: T[], order: string[] = CATEGORIES.map((c) => c.id)) {
  return order
    .map((id) => ({
      id,
      name: CATEGORIES.find((c) => c.id === id)?.name ?? id,
      count: rows.filter((r) => r.categoryId === id).length,
    }))
    .filter((c) => c.count > 0);
}

// ── A. Catalog filter bar, verbatim: searchable category select + search, filtering. ──────────
export function SelectFilters({ placeholder, categoryIds }: { placeholder: string; categoryIds?: string[] }) {
  const categories = categoryIds ? CATEGORIES.filter((c) => categoryIds.includes(c.id)) : CATEGORIES;
  return (
    <IngredientsFilterBar
      categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.id }))}
      searchPlaceholder={placeholder}
    />
  );
}

// ── B. Search + single-select chips with live counts, filtering. ──────────────────────────────
export function ChipFilters({ placeholder, counts }: { placeholder: string; counts: CategoryCount[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const selected = params.get("category");
  // Keep the selected chip even when the search leaves it empty, so it can be cleared.
  const chips =
    selected && !counts.some((c) => c.id === selected)
      ? [...counts, { id: selected, name: CATEGORIES.find((c) => c.id === selected)?.name ?? selected, count: 0 }]
      : counts;
  const total = counts.reduce((sum, c) => sum + c.count, 0);

  const select = (id: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (id) next.set("category", id);
    else next.delete("category");
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const chip = (id: string | null, name: string, count: number) => {
    const isSelected = selected === id;
    return (
      <SegmentedFilterButton
        key={id ?? "all"}
        selected={isSelected}
        role="radio"
        aria-checked={isSelected}
        className="shrink-0 snap-start"
        onClick={() => select(id)}
      >
        {name}
        <span className="tabular-nums text-muted-foreground">{count}</span>
      </SegmentedFilterButton>
    );
  };

  return (
    <div className="flex flex-col gap-item">
      <SearchInput placeholder={placeholder} className="w-full md:w-80" resetParamsOnChange={[]} />
      {/* Same strip mechanics as the Groceries edit chips: one row, swipe when it overflows. */}
      <div className="chip-strip-fade relative -mx-gutter px-gutter">
        <div className="scroll-touch snap-x w-full min-w-0 overflow-x-auto overflow-y-hidden overscroll-x-contain hide-scrollbar py-1">
          <SegmentedFilterGroup aria-label="Category" className="w-max max-w-none flex-nowrap gap-item">
            {chip(null, "All", total)}
            {chips.map((c) => chip(c.id, c.name, c.count))}
          </SegmentedFilterGroup>
        </div>
      </div>
    </div>
  );
}

// ── C. Search filters; sticky chips jump between sections and follow the scroll. ──────────────
const STICKY_OFFSET_PX = 64;

export function useCategoryJump(sectionIds: string[]) {
  const [active, setActive] = useState<string | null>(null);
  const [optimistic, setOptimistic] = useState<string | null>(null);
  const key = sectionIds.join("|");

  useEffect(() => {
    const ids = key ? key.split("|") : [];
    if (ids.length === 0) return;
    const scroller: EventTarget = getAppScrollParent() ?? window;
    let ticking = false;
    const update = () => {
      ticking = false;
      const scrollY = getAppScrollY();
      const scrollerTop = getAppScrollParent()?.getBoundingClientRect().top ?? 0;
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(`section-${id}`);
        if (!el) continue;
        if (el.getBoundingClientRect().top - scrollerTop + scrollY - STICKY_OFFSET_PX <= scrollY) current = id;
      }
      setActive(current);
      setOptimistic((prev) => (prev === current ? null : prev));
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => scroller.removeEventListener("scroll", onScroll);
  }, [key]);

  const select = useCallback((id: string) => {
    setOptimistic(id);
    const el = document.getElementById(`section-${id}`);
    if (!el) return;
    const scrollerTop = getAppScrollParent()?.getBoundingClientRect().top ?? 0;
    const top = el.getBoundingClientRect().top - scrollerTop + getAppScrollY() - STICKY_OFFSET_PX;
    appScrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, []);

  const selectedId = optimistic ?? (active && sectionIds.includes(active) ? active : (sectionIds[0] ?? null));
  return { selectedId, select };
}

export function JumpStrip({ sections }: { sections: CategoryCount[] }) {
  const { selectedId, select } = useCategoryJump(sections.map((s) => s.id));
  return (
    <GroceriesEditCategoryNav
      className="mb-item"
      sections={sections.map((s) => ({ categoryId: s.id, title: s.name }))}
      selectedCategoryId={selectedId}
      onCategorySelect={select}
    />
  );
}

export function JumpSearch({ placeholder }: { placeholder: string }) {
  return <SearchInput placeholder={placeholder} className="w-full md:w-80" resetParamsOnChange={[]} />;
}
