"use client";

// PROTOTYPE — four ways to add items to a saved list. All share the Category select + Search items
// filter bar the user picked. Delete with /proto.
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Check, Pencil, Plus, SearchIcon, Trash2, XIcon } from "lucide-react";
import { IngredientsFilterBar } from "@/components/ingredients/ingredients-filter-bar";
import { IngredientIcon } from "@/components/ingredient-icon";
import { TopbarConfigController } from "@/components/topbar-config";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { FieldGroup } from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { SearchField, SearchFieldClear, SearchFieldInput } from "@/components/ui/searchfield";
import { useIsMobile } from "@/hooks/use-mobile";
import { ROUTES } from "@/lib/constants";
import { useFilterParams } from "../list-filters/filters";
import { TaskPanel } from "../overlays/task-panel";
import { CATALOG_ITEMS, CATEGORIES, type MockCatalogItem } from "../_shared/mock-data";
import { MockSavedListBody, MockSavedListDialogs, useMockSavedLists, type MockSavedLists } from "../_shared/mock-saved-lists";
import { textMatches } from "../_shared/text-match";
import { LIST_ROWS, LIST_SECTION, LIST_SECTIONS, SectionHeading } from "../_shared/list-section";
import { cn } from "@/lib/utils";

const categoryName = (id: string) => CATEGORIES.find((c) => c.id === id)?.name ?? id;

/** Detail-page chrome shared by every variant. */
function Chrome({ s, extraActions = [] }: { s: MockSavedLists; extraActions?: Parameters<typeof TopbarConfigController>[0]["config"]["actions"] }) {
  const savedCrumb = { label: "Saved lists", href: ROUTES.savedLists };
  return (
    <TopbarConfigController
      config={{
        autosave: true,
        back: savedCrumb,
        breadcrumbs: [{ label: "Groceries", href: ROUTES.groceriesCurrent }, savedCrumb, { label: s.active?.name ?? "" }],
        actions: extraActions,
        overflowMenu: {
          ariaLabel: "Saved list actions",
          items: [
            { id: "rename", label: "Rename list", icon: <Pencil />, onSelect: () => s.setNameDialog("rename") },
            { id: "delete", label: "Delete list", icon: <Trash2 />, destructive: true, onSelect: () => s.setDeleteOpen(true) },
          ],
        },
      }}
    />
  );
}

/** Category select + Search items, exactly the Catalog filter bar, limited to this list's categories. */
function ListFilters({ s, placeholder = "Search items" }: { s: MockSavedLists; placeholder?: string }) {
  const ids = new Set(CATALOG_ITEMS.filter((i) => s.active?.itemIds.includes(i.id)).map((i) => i.categoryId));
  return (
    <IngredientsFilterBar
      categories={CATEGORIES.filter((c) => ids.has(c.id)).map((c) => ({ id: c.id, name: c.name, slug: c.id }))}
      searchPlaceholder={placeholder}
    />
  );
}

/** One catalog row with an add/remove toggle; the whole row is the hit area. */
function ToggleRow({ item, inList, onToggle }: { item: MockCatalogItem; inList: boolean; onToggle: () => void }) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={inList}
        aria-label={`${inList ? "Remove" : "Add"} ${item.name}`}
        onClick={onToggle}
        className="flex min-h-14 w-full items-center gap-item rounded-md border border-border bg-card p-nest text-left outline-none transition-colors hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[in=true]:bg-accent"
        data-in={inList}
      >
        <IngredientIcon icon={item.icon} name="" size={28} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate type-title text-foreground">{item.name}</span>
          <span className="type-caption text-muted-foreground">{categoryName(item.categoryId)}</span>
        </span>
        <span
          aria-hidden
          className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground data-[in=true]:border-primary data-[in=true]:bg-primary data-[in=true]:text-primary-foreground"
          data-in={inList}
        >
          {inList ? <Check className="size-4" /> : <Plus className="size-4" />}
        </span>
      </button>
    </li>
  );
}

function toggle(s: MockSavedLists, id: string) {
  if (s.active?.itemIds.includes(id)) s.removeItem(id);
  else s.addItem(id);
}

// ── 1. Picker (current) ────────────────────────────────────────────────────────────────────────
export function V1Picker() {
  const s = useMockSavedLists("party");
  const { query, category } = useFilterParams();
  return (
    <>
      <Chrome s={s} />
      <div className="page-container">
        <MockSavedListBody s={s} query={query} categoryId={category} controls={<ListFilters s={s} />} />
      </div>
      <MockSavedListDialogs s={s} />
    </>
  );
}

// ── 2. Multi-pick: the picker stays open, ticks show what's in the list, tap toggles ──────────
function MultiPickPanel({ s }: { s: MockSavedLists }) {
  return (
    <Command className="h-auto">
      <CommandInput placeholder="Search items" autoFocus />
      <CommandList className="max-h-80 overscroll-contain">
        <CommandEmpty>No item found.</CommandEmpty>
        {CATEGORIES.map((c) => {
          const items = CATALOG_ITEMS.filter((i) => i.categoryId === c.id);
          if (items.length === 0) return null;
          return (
            <CommandGroup key={c.id} heading={c.name}>
              {items.map((i) => {
                const inList = Boolean(s.active?.itemIds.includes(i.id));
                return (
                  <CommandItem key={i.id} value={`${i.name} ${c.name}`} onSelect={() => toggle(s, i.id)} aria-checked={inList} role="option">
                    <IngredientIcon icon={i.icon} name="" size={16} />
                    <span className="min-w-0 flex-1 truncate">{i.name}</span>
                    {inList ? <Check className="size-4 text-primary" aria-hidden /> : null}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          );
        })}
      </CommandList>
    </Command>
  );
}

function MultiPickTrigger(props: React.ComponentProps<typeof Button>) {
  return (
    <Button variant="outline" className="w-full justify-start font-normal text-muted-foreground lg:w-96" {...props}>
      <Plus aria-hidden />
      Add items…
    </Button>
  );
}

export function V2MultiPick() {
  const s = useMockSavedLists("party");
  const { query, category } = useFilterParams();
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const count = s.active?.itemIds.length ?? 0;

  const picker = isMobile ? (
    <Drawer open={open} onOpenChange={setOpen}>
      <MultiPickTrigger onClick={() => setOpen(true)} />
      <DrawerContent className="[&>div:first-child]:bg-border">
        <DrawerHeader className="px-4 pt-3 pb-item text-left">
          <DrawerTitle className="type-label text-muted-foreground">Add items</DrawerTitle>
          <DrawerDescription className="sr-only">Tap items to add or remove them</DrawerDescription>
        </DrawerHeader>
        <div className="px-4">
          <MultiPickPanel s={s} />
        </div>
        <DrawerFooter className="flex-row items-center justify-between">
          <span className="type-body tabular-nums text-muted-foreground">{count} in this list</span>
          <Button onClick={() => setOpen(false)}>Done</Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  ) : (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <MultiPickTrigger />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
        <MultiPickPanel s={s} />
        <div className="flex items-center justify-between border-t border-border px-3 py-2">
          <span className="type-caption tabular-nums text-muted-foreground">{count} in this list</span>
          <Button size="sm" onClick={() => setOpen(false)}>
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );

  return (
    <>
      <Chrome s={s} />
      <div className="page-container">
        <div className={count > 0 ? "pt-1 pb-1" : "pt-1 pb-4"}>{picker}</div>
        <MockSavedListBody s={s} query={query} categoryId={category} controls={<ListFilters s={s} />} showPicker={false} />
      </div>
      <MockSavedListDialogs s={s} />
    </>
  );
}

// ── 3. One search: the list's search also offers catalog items that aren't in it yet ─────────
export function V3OneSearch() {
  const s = useMockSavedLists("party");
  const { query, category } = useFilterParams();
  const suggestions = query.trim()
    ? CATALOG_ITEMS.filter(
        (i) => !s.active?.itemIds.includes(i.id) && (!category || i.categoryId === category) && textMatches(query, i.name),
      ).slice(0, 6)
    : [];
  const listHasMatch = CATALOG_ITEMS.some(
    (i) => s.active?.itemIds.includes(i.id) && (!category || i.categoryId === category) && textMatches(query, i.name),
  );
  const empty = (s.active?.itemIds.length ?? 0) === 0;

  const afterList: ReactNode = query.trim() ? (
    <section className={cn(LIST_SECTION, "pt-6")} aria-labelledby="add-suggestions">
      <SectionHeading
        as="h3"
        id="add-suggestions"
        name={suggestions.length > 0 ? "Add to this list" : listHasMatch ? "Nothing else to add" : `No “${query.trim()}” in your catalog`}
        count={suggestions.length > 0 ? suggestions.length : undefined}
      />
      {suggestions.length > 0 ? (
        <ul className={LIST_ROWS}>
          {suggestions.map((i) => (
            <ToggleRow key={i.id} item={i} inList={false} onToggle={() => s.addItem(i.id)} />
          ))}
        </ul>
      ) : null}
    </section>
  ) : null;

  return (
    <>
      <Chrome s={s} />
      <div className="page-container">
        {/* An empty list still needs the search, because it's now the only way to add. */}
        {empty ? <ListFiltersAlways placeholder="Search to add items" /> : null}
        <MockSavedListBody
          s={s}
          query={query}
          categoryId={category}
          controls={<ListFilters s={s} placeholder="Search or add items" />}
          showPicker={false}
          afterList={afterList}
          hideNoMatch={suggestions.length > 0}
        />
      </div>
      <MockSavedListDialogs s={s} />
    </>
  );
}

function ListFiltersAlways({ placeholder }: { placeholder: string }) {
  return (
    <IngredientsFilterBar
      categories={CATEGORIES.map((c) => ({ id: c.id, name: c.name, slug: c.id }))}
      searchPlaceholder={placeholder}
    />
  );
}

// ── 4. Browse sheet: "Add items" opens the catalog by category, with its own search ───────────
export function BrowsePanel({ s }: { s: MockSavedLists }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const groups = useMemo(
    () =>
      CATEGORIES.filter((c) => !cat || c.id === cat)
        .map((c) => ({ c, items: CATALOG_ITEMS.filter((i) => i.categoryId === c.id && textMatches(q, i.name)) }))
        .filter((g) => g.items.length > 0),
    [q, cat],
  );
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Same control pair as the page filters: Category select, then search. */}
      <div className="grid grid-cols-2 gap-2 px-sheet pt-sheet pb-4">
        <SearchableSelect
          options={CATEGORIES.map((c) => ({ value: c.id, label: c.name }))}
          value={cat}
          onValueChange={setCat}
          placeholder="Category"
          searchPlaceholder="Search categories…"
          emptyLabel="No category found."
          allowClear
          clearLabel="Clear category filter"
          className="w-full"
        />
        <SearchField value={q} onChange={setQ} aria-label="Search items">
          <FieldGroup>
            <SearchIcon aria-hidden className="size-4 text-muted-foreground" />
            <SearchFieldInput placeholder="Search items" />
            <SearchFieldClear>
              <XIcon aria-hidden className="size-4" />
            </SearchFieldClear>
          </FieldGroup>
        </SearchField>
      </div>
      <div className={cn(LIST_SECTIONS, "min-h-0 flex-1 overflow-y-auto overscroll-contain px-sheet pb-4")}>
        {groups.length === 0 ? <p className="type-caption text-muted-foreground">No items match these filters.</p> : null}
        {groups.map(({ c, items }) => (
          <section key={c.id} className={LIST_SECTION}>
            <SectionHeading as="h3" name={c.name} count={items.length} />
            <ul className={LIST_ROWS}>
              {items.map((i) => (
                <ToggleRow key={i.id} item={i} inList={Boolean(s.active?.itemIds.includes(i.id))} onToggle={() => toggle(s, i.id)} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

export function V4Browse() {
  const s = useMockSavedLists("party");
  const { query, category } = useFilterParams();
  const [open, setOpen] = useState(false);
  const count = s.active?.itemIds.length ?? 0;
  const footer = (
    <div className="flex items-center justify-between gap-3">
      <span className="type-body tabular-nums text-muted-foreground">{count} in this list</span>
      <Button onClick={() => setOpen(false)}>Done</Button>
    </div>
  );

  return (
    <>
      <Chrome
        s={s}
        extraActions={[{ id: "add-items", label: "Add items", onClick: () => setOpen(true), variant: "outline", size: "default", icon: <Plus /> }]}
      />
      <div className="page-container">
        <MockSavedListBody s={s} query={query} categoryId={category} controls={<ListFilters s={s} />} showPicker={false} />
      </div>
      <TaskPanel
        open={open}
        onOpenChange={setOpen}
        title="Add items"
        description="Tap items to add or remove them. Changes save as you go."
        footer={footer}
      >
        <BrowsePanel s={s} />
      </TaskPanel>
      <MockSavedListDialogs s={s} />
    </>
  );
}
