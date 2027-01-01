"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, List, Plus, SearchX } from "lucide-react";
import { createIngredientListAction } from "@/actions/ingredient-list-actions";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { TopbarConfigController } from "@/components/topbar-config";
import { IconSearchInput } from "@/components/icon-search-input";
import { SavedListNameDialog } from "@/components/groceries/library/saved-list-name-dialog";
import type { IngredientListWithItems } from "@/lib/db/ingredient-lists";
import { ROUTES } from "@/lib/constants";
import { matchesGroceryName } from "@/lib/groceries/list-filters";

export function SavedListsManager({ lists }: { lists: IngredientListWithItems[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const openCreate = useCallback(() => setOpen(true), []);
  const config = useMemo(() => ({
    title: "Saved lists", autosave: true,
    back: { label: "Groceries", href: ROUTES.groceriesCurrent },
    breadcrumbs: [{ label: "Groceries", href: ROUTES.groceriesCurrent }, { label: "Saved lists" }],
    actions: [{ id: "new-list", label: "New list", onClick: openCreate, variant: "outline" as const, size: "default" as const, icon: <Plus /> }],
  }), [openCreate]);
  const visible = lists.filter((list) => matchesGroceryName(list.name, query));

  return (
    <div className="page-container">
      <TopbarConfigController config={config} />
      <div className="pt-1 pb-4"><IconSearchInput aria-label="Search list names" placeholder="Search list names" value={query} onValueChange={setQuery} className="w-full md:w-72" /></div>
      {visible.length === 0 ? (
        lists.length ? (
          <EmptyState size="page" icon={SearchX} title="No lists match your search" description="Try changing or clearing your search." action={<Button type="button" variant="outline" onClick={() => setQuery("")}>Clear search</Button>} />
        ) : (
          <EmptyState size="page" icon={List} title="No saved lists yet" description="Create a list to keep items you buy often." action={<Button type="button" onClick={openCreate}>New list</Button>} />
        )
      ) : <div className="flex flex-col gap-item">{visible.map((list) => (
        <Link key={list.id} href={`${ROUTES.savedLists}/${list.id}`} className="flex items-center justify-between gap-item rounded-md border border-border bg-card p-nest hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary">
          <span className="min-w-0"><span className="block truncate type-title">{list.name}</span><span className="type-caption text-muted-foreground">Updated {new Date(list.updatedAt).toLocaleDateString()} · {list.items.length} {list.items.length === 1 ? "item" : "items"}</span></span><ChevronRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      ))}</div>}
      <SavedListNameDialog open={open} onOpenChange={setOpen} title="New list" initialName="" onSubmit={async (name) => {
        const result = await createIngredientListAction({ name });
        if (result.type === "error") return result.message;
        setOpen(false);
        router.push(`${ROUTES.savedLists}/${result.listId}`);
        router.refresh();
      }} />
    </div>
  );
}
