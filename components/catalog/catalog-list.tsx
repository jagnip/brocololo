"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Package, Pencil, SearchX, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteShoppingItemAction } from "@/actions/shopping-item-actions";
import { EmptyState } from "@/components/empty-state";
import { IngredientIcon } from "@/components/ingredient-icon";
import { IngredientRowActions } from "@/components/ingredients/ingredient-row-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ROUTES } from "@/lib/constants";
import type { CatalogItem, CatalogPageData } from "@/lib/db/catalog";
import { formatIngredientDescription } from "@/lib/ingredients/format";
import { cn } from "@/lib/utils";

export function CatalogList({ initialData, isAdmin, q, categorySlug }: {
  initialData: CatalogPageData;
  isAdmin: boolean;
  q?: string;
  categorySlug?: string;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  useEffect(() => {
    if (!data.nextCursor || error) return;
    const controller = new AbortController();
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting) || busy.current) return;
      busy.current = true;
      setLoading(true);
      const params = new URLSearchParams({ cursor: JSON.stringify(data.nextCursor) });
      if (q) params.set("q", q);
      if (categorySlug) params.set("category", categorySlug);
      void fetch(`/api/catalog?${params}`, { signal: controller.signal })
        .then((response) => {
          if (!response.ok) throw new Error("Failed to load catalog");
          return response.json() as Promise<CatalogPageData>;
        })
        .then((next) => setData((current) => ({ ...next, counts: current.counts, items: [...current.items, ...next.items] })))
        .catch(() => { if (!controller.signal.aborted) setError(true); })
        .finally(() => { busy.current = false; if (!controller.signal.aborted) setLoading(false); });
    }, { rootMargin: "400px 0px" });
    if (sentinel.current) observer.observe(sentinel.current);
    return () => { controller.abort(); observer.disconnect(); busy.current = false; };
  }, [data.nextCursor, q, categorySlug, error]);

  const sections = new Map<string, { name: string; items: CatalogItem[] }>();
  for (const item of data.items) {
    const section = sections.get(item.categoryId) ?? { name: item.categoryName, items: [] };
    section.items.push(item);
    sections.set(item.categoryId, section);
  }

  return (
    <div className="group-has-[[data-pending='true']]:animate-pulse">
      {data.items.length === 0 ? (
        q || categorySlug ? (
          <EmptyState
            size="page"
            icon={SearchX}
            title="No items match these filters"
            description="Try changing or clearing your filters."
            action={<Button variant="outline" onClick={() => router.push(ROUTES.catalog)}>Clear filters</Button>}
          />
        ) : (
          <EmptyState
            size="page"
            icon={Package}
            title="No items yet"
            description="Add ingredients and shopping items to build your catalog."
            action={<Button asChild><Link href={ROUTES.catalogCreate}>Create item</Link></Button>}
          />
        )
      ) : [...sections].map(([id, section]) => (
        <section key={id} className="mb-block">
          <h2 className="type-label text-muted-foreground">{section.name} ({data.counts[id] ?? 0})</h2>
          <ul className="mt-item flex flex-col gap-item">
            {section.items.map((item) => <CatalogRow key={`${item.kind}:${item.id}`} item={item} isAdmin={isAdmin} onDelete={() => setData((current) => ({ ...current, items: current.items.filter((row) => row.kind !== item.kind || row.id !== item.id), counts: { ...current.counts, [item.categoryId]: Math.max(0, (current.counts[item.categoryId] ?? 1) - 1) } }))} />)}
          </ul>
        </section>
      ))}
      <div ref={sentinel} aria-hidden="true" className="h-1" />
      <div aria-live="polite" className="type-body text-muted-foreground">
        {loading ? "Loading more items..." : null}
        {error ? <Button variant="outline" onClick={() => setError(false)}>Retry loading items</Button> : null}
      </div>
    </div>
  );
}

function CatalogRow({ item, isAdmin, onDelete }: { item: CatalogItem; isAdmin: boolean; onDelete: () => void }) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, startDeleting] = useTransition();
  const metadata = formatIngredientDescription(item.descriptor, item.brand);
  return (
    <li data-kind={item.kind} className="group/row overflow-hidden rounded-md border border-border bg-card">
      <div className={cn("flex flex-wrap items-center gap-comfort px-comfort", metadata ? "min-h-14 py-comfort" : "min-h-12 py-1")}>
        <div className="flex min-w-0 flex-1 basis-40 items-center gap-comfort">
          <span className="flex size-10 shrink-0 items-center justify-center">
            <IngredientIcon icon={item.icon} name={item.name} size={28} />
          </span>
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="type-title wrap-anywhere" title={item.name}>{item.name}</p>
            {metadata ? <p className="type-body text-muted-foreground wrap-anywhere">{metadata}</p> : null}
          </div>
        </div>
        <div className="ml-auto shrink-0">
          {item.kind === "ingredient" && item.slug ? <IngredientRowActions ingredient={{ id: item.id, name: item.name, slug: item.slug, isGlobal: item.userId === null }} isAdmin={isAdmin} /> : (
            <div className="flex shrink-0 items-center gap-1 opacity-0 pointer-events-none max-md:opacity-100 max-md:pointer-events-auto group-hover/row:opacity-100 group-hover/row:pointer-events-auto group-focus-within/row:opacity-100 group-focus-within/row:pointer-events-auto">
              <Button asChild variant="outline" size="icon-sm"><Link href={ROUTES.shoppingItemEdit(item.id)} aria-label={`Edit ${item.name}`}><Pencil /></Link></Button>
              {(isAdmin || item.userId !== null) && <Button variant="outline" size="icon-sm" aria-label={`Delete ${item.name}`} onClick={() => setDeleteOpen(true)}><Trash2 /></Button>}
            </div>
          )}
        </div>
      </div>
      {item.kind === "ingredient" ? (
        <div aria-label="Nutrition per 100g" className="hidden flex-wrap gap-1 border-t border-border bg-muted px-comfort py-item tabular-nums md:flex">
          <Badge variant="outline">{item.calories} kcal</Badge><Badge variant="outline">{item.fats}g fat</Badge><Badge variant="outline">{item.carbs}g carbs</Badge><Badge variant="outline">{item.proteins}g protein</Badge>
        </div>
      ) : null}
      {item.kind === "shoppingItem" && <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {item.name}?</AlertDialogTitle>
            <AlertDialogDescription>It will be removed from your Saved lists. Existing grocery lists keep it. This can&apos;t be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={deleting} onClick={(event) => {
              event.preventDefault();
              startDeleting(async () => {
                try {
                  const result = await deleteShoppingItemAction({ shoppingItemId: item.id });
                  if (result.type === "error") { toast.error(result.message); return; }
                  setDeleteOpen(false);
                  onDelete();
                } catch {
                  toast.error("Could not delete shopping item. Try again.");
                }
              });
            }}>{deleting ? "Deleting…" : "Delete"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>}
    </li>
  );
}
