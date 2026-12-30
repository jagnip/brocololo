"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, List, Plus } from "lucide-react";
import { createIngredientListAction } from "@/actions/ingredient-list-actions";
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
      <div className="pt-1 pb-4"><IconSearchInput aria-label="Search list names" placeholder="Search list names" value={query} onChange={(event) => setQuery(event.target.value)} className="w-full md:w-72" /></div>
      {visible.length === 0 ? (
        <div role="status" className="flex flex-col items-center justify-center gap-comfort rounded-xl border border-dashed border-border bg-card px-empty-x py-empty-y text-center">
          <div className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden="true"><List /></div>
          <div className="space-y-cozy"><p className="type-title text-foreground">{lists.length ? "No lists match your search" : "No saved lists"}</p><p className="type-body-relaxed text-muted-foreground">{lists.length ? "Try changing or clearing your search." : "Create a list to keep items for later."}</p></div>
        </div>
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
