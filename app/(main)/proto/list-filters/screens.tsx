"use client";

// PROTOTYPE — Groceries list, Saved list detail and Catalog, each rendering one filter direction.
import { useMemo, useState } from "react";
import { ChevronDown, History, List, Pencil, Plus, Share, Store, Trash2 } from "lucide-react";
import { IngredientIcon } from "@/components/ingredient-icon";
import { MobileSectionLinks } from "@/components/mobile-section-links";
import { TopbarConfigController } from "@/components/topbar-config";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { ViewTabs } from "@/components/view-tabs";
import { ROUTES } from "@/lib/constants";
import { CATALOG_ITEMS, CATEGORIES, PLAN_LABEL, type MockCatalogItem } from "../_shared/mock-data";
import {
  MockGroceryDialogs,
  MockGroceryList,
  groceryRowVisible,
  layoutLabel,
  useMockGroceries,
} from "../_shared/mock-groceries";
import { MockSavedListBody, MockSavedListDialogs, useMockSavedLists } from "../_shared/mock-saved-lists";
import { NoMatch } from "../_shared/no-match";
import { textMatches } from "../_shared/text-match";
import { LIST_SECTION, LIST_SECTIONS, SectionHeading } from "../_shared/list-section";
import {
  ChipFilters,
  JumpSearch,
  JumpStrip,
  SelectFilters,
  countByCategory,
  useFilterParams,
  type FilterVariant,
} from "./filters";

/** Filter controls for one screen. `jump` renders its strip separately (it must sit at the scroll top). */
function Filters({
  variant,
  placeholder,
  counts,
}: {
  variant: FilterVariant;
  placeholder: string;
  counts: ReturnType<typeof countByCategory>;
}) {
  if (variant === "select") return <SelectFilters placeholder={placeholder} categoryIds={counts.map((c) => c.id)} />;
  if (variant === "chips") return <ChipFilters placeholder={placeholder} counts={counts} />;
  return <JumpSearch placeholder={placeholder} />;
}

// ── Groceries list (Split by object controls) ─────────────────────────────────────────────────
export function GroceriesScreen({ variant }: { variant: FilterVariant }) {
  const g = useMockGroceries();
  const [showBought, setShowBought] = useState(false);
  const { query, category } = useFilterParams();
  const mode = query.trim() || showBought ? "all" : "to-buy";
  const activeCategory = variant === "jump" ? null : category;
  const counts = countByCategory(
    g.items.filter((i) => groceryRowVisible(i, mode, query)),
    g.activeLayout.order,
  );

  return (
    <>
      <TopbarConfigController
        config={{
          back: null,
          autosave: true,
          breadcrumbs: [{ label: "Groceries", href: ROUTES.groceriesCurrent }, { label: PLAN_LABEL }],
          actions: [{ id: "edit", label: "Edit groceries", onClick: () => undefined, variant: "outline", size: "default", icon: <Pencil /> }],
          overflowMenu: {
            ariaLabel: "Grocery list actions",
            items: [
              { id: "share", label: "Share", icon: <Share />, onSelect: () => g.setShareOpen(true) },
              { id: "delete", label: "Delete groceries list", icon: <Trash2 />, destructive: true, onSelect: () => g.setDeleteOpen(true) },
            ],
          },
        }}
      />
      <MobileSectionLinks
        links={[
          { href: ROUTES.groceriesPast, label: "Past lists", icon: <History /> },
          { href: ROUTES.savedLists, label: "Saved lists", icon: <List /> },
        ]}
      />
      {variant === "jump" ? <JumpStrip sections={counts} /> : null}
      <div className="page-container">
        <Filters variant={variant} placeholder="Search items or recipes" counts={counts} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="min-w-0 max-w-full justify-start sm:max-w-80" aria-label={`Supermarket layout: ${layoutLabel(g.activeLayout)}`}>
                <Store className="text-muted-foreground" aria-hidden />
                <span className="min-w-0 truncate">{layoutLabel(g.activeLayout)}</span>
                <ChevronDown className="text-muted-foreground" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-72">
              <DropdownMenuLabel className="type-overline">Supermarket layout</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={g.activeLayout.id} onValueChange={g.switchLayout}>
                {g.layouts.map((l) => (
                  <DropdownMenuRadioItem key={l.id} value={l.id}>
                    {layoutLabel(l)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled={g.activeLayout.isBuiltIn} onSelect={() => g.setLayoutDialog("edit")}>
                <Pencil aria-hidden />
                Edit aisle order
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => g.setLayoutDialog("create")}>
                <Plus aria-hidden />
                New layout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <label className="ml-auto flex min-h-11 shrink-0 cursor-pointer items-center gap-3 type-body text-foreground">
            <span>
              Show bought <span className="tabular-nums text-muted-foreground">({g.boughtCount})</span>
            </span>
            <Switch checked={showBought} onCheckedChange={setShowBought} />
          </label>
        </div>
        <MockGroceryList g={g} mode={mode} query={query} categoryId={activeCategory} />
      </div>
      <MockGroceryDialogs g={g} />
    </>
  );
}

// ── Saved list detail ─────────────────────────────────────────────────────────────────────────
export function SavedListScreen({ variant }: { variant: FilterVariant }) {
  // A longer list than the demo default so filtering has something to do.
  const s = useMockSavedLists("party");
  const { query, category } = useFilterParams();
  const listItems = CATALOG_ITEMS.filter((i) => s.active?.itemIds.includes(i.id));
  // Category options come from the whole list, so picking one never empties the menu.
  const counts = countByCategory(listItems);
  const savedCrumb = { label: "Saved lists", href: ROUTES.savedLists };

  return (
    <>
      <TopbarConfigController
        config={{
          autosave: true,
          back: savedCrumb,
          breadcrumbs: [{ label: "Groceries", href: ROUTES.groceriesCurrent }, savedCrumb, { label: s.active?.name ?? "" }],
          actions: [],
          overflowMenu: {
            ariaLabel: "Saved list actions",
            items: [
              { id: "rename", label: "Rename list", icon: <Pencil />, onSelect: () => s.setNameDialog("rename") },
              { id: "delete", label: "Delete list", icon: <Trash2 />, destructive: true, onSelect: () => s.setDeleteOpen(true) },
            ],
          },
        }}
      />
      {variant === "jump" ? <JumpStrip sections={counts} /> : null}
      <div className="page-container">
        <MockSavedListBody
          s={s}
          query={query}
          categoryId={variant === "jump" ? null : category}
          controls={<Filters variant={variant} placeholder="Search items" counts={counts} />}
        />
      </div>
      <MockSavedListDialogs s={s} />
    </>
  );
}

// ── Catalog (Ingredients view) ────────────────────────────────────────────────────────────────
function CatalogRow({ item, showCategory }: { item: MockCatalogItem; showCategory: boolean }) {
  const meta = [item.descriptor, item.brand].filter(Boolean).join(", ");
  const category = CATEGORIES.find((c) => c.id === item.categoryId);
  const nutrition = (
    <>
      <li><Badge variant="outline">{item.calories} kcal</Badge></li>
      <li><Badge variant="outline">{item.fats}g fat</Badge></li>
      <li><Badge variant="outline">{item.carbs}g carbs</Badge></li>
      <li><Badge variant="outline">{item.proteins}g protein</Badge></li>
    </>
  );
  // Same markup as IngredientRow, minus the admin row actions.
  return (
    <li className="group/row flex min-h-14 flex-col justify-center gap-item rounded-md border border-border bg-card p-nest transition-colors hover:bg-muted/40 focus-within:bg-muted/40">
      <div className="flex items-start justify-between gap-item md:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-item md:items-center">
          <IngredientIcon icon={item.icon} name={item.name} size={28} />
          <div className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 sm:gap-item">
            <p className="min-w-0 truncate type-title">
              {item.name}
              {meta ? <span className="text-muted-foreground"> ({meta})</span> : null}
            </p>
            {showCategory && category ? <Badge variant="secondary">{category.name}</Badge> : null}
          </div>
        </div>
        <ul aria-label="Nutrition per 100g" className="hidden shrink-0 items-center gap-1 md:flex">
          {nutrition}
        </ul>
      </div>
      <ul aria-label="Nutrition per 100g" className="flex flex-wrap items-center gap-1 md:hidden">
        {nutrition}
      </ul>
    </li>
  );
}

export function CatalogScreen({ variant }: { variant: FilterVariant }) {
  const { query, category } = useFilterParams();
  const [view, setView] = useState<"ingredients" | "shopping-items">("ingredients");
  const source = useMemo(
    () => CATALOG_ITEMS.filter((i) => (view === "shopping-items" ? i.categoryId === "household" : i.categoryId !== "household")),
    [view],
  );
  const searched = source.filter((i) =>
    textMatches(query, i.name, i.descriptor, i.brand, CATEGORIES.find((c) => c.id === i.categoryId)?.name),
  );
  const counts = countByCategory(searched);
  const activeCategory = variant === "jump" ? null : category;
  const rows = searched.filter((i) => !activeCategory || i.categoryId === activeCategory);
  const noun = view === "ingredients" ? "ingredients" : "shopping items";

  const subNav = useMemo(
    () => (
      <ViewTabs
        aria-label="Catalog view"
        value={view}
        onValueChange={setView}
        options={[
          { value: "ingredients", label: "Ingredients" },
          { value: "shopping-items", label: "Shopping items" },
        ]}
      />
    ),
    [view],
  );

  return (
    <>
      <TopbarConfigController
        config={{ breadcrumbs: [{ label: "Catalog" }], back: { label: "More", href: ROUTES.more }, subNav, actions: [] }}
      />
      {variant === "jump" ? <JumpStrip sections={counts} /> : null}
      <div className="page-container space-y-6">
        <Filters
          variant={variant}
          placeholder={view === "ingredients" ? "Search ingredients" : "Search shopping items"}
          counts={counts}
        />
        {rows.length === 0 ? (
          <NoMatch noun={noun} />
        ) : variant === "jump" ? (
          // Jumping needs sections, so this direction groups the Catalog by category.
          <div className={LIST_SECTIONS}>
            {counts.map((c) => (
              <section key={c.id} id={`section-${c.id}`} className={LIST_SECTION}>
                <SectionHeading name={c.name} count={rows.filter((r) => r.categoryId === c.id).length} />
                <ul className="flex flex-col gap-item">
                  {rows.filter((r) => r.categoryId === c.id).map((r) => (
                    <CatalogRow key={r.id} item={r} showCategory={false} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <ul className="flex flex-col gap-item">
            {rows.map((r) => (
              <CatalogRow key={r.id} item={r} showCategory />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
