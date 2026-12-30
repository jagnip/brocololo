"use client";

// PROTOTYPE — /proto/saved-lists-nav variants.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { NoMatch } from "../_shared/no-match";
import { SearchInput } from "@/components/search";
import { textMatches } from "../_shared/text-match";
import { BreadcrumbSwitcherSelect } from "@/components/breadcrumb-switcher-select";
import { TopbarConfigController } from "@/components/topbar-config";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ROUTES } from "@/lib/constants";
import { DataToggle, SAVED_LIST_DATA_STATES, useDataState } from "../_shared/data-toggle";
import { MockSavedListBody, MockSavedListDialogs, itemCountLabel, useMockSavedLists, type MockSavedLists } from "../_shared/mock-saved-lists";

const groceriesCrumb = { label: "Groceries", href: ROUTES.groceriesCurrent };

function addListAction(s: MockSavedLists) {
  return {
    id: "add",
    label: "Add list",
    onClick: () => s.setNameDialog("create"),
    variant: "outline" as const,
    size: "default" as const,
    icon: <Plus />,
  };
}

function listMenu(s: MockSavedLists, extra: { id: string; label: string; icon: React.ReactNode; onSelect: () => void }[] = []) {
  return {
    ariaLabel: "Saved list actions",
    items: [
      ...extra,
      { id: "rename", label: "Rename list", icon: <Pencil />, onSelect: () => s.setNameDialog("rename") },
      { id: "delete", label: "Delete list", icon: <Trash2 />, destructive: true, onSelect: () => s.setDeleteOpen(true) },
    ],
  };
}

/** Baseline: in-page Select picks the list; Add list + ⋯ (rename/delete) in the header. */
export function V1Current() {
  const s = useMockSavedLists();
  return (
    <>
      <TopbarConfigController
        config={{
          title: "Saved lists",
          autosave: true,
          back: groceriesCrumb,
          breadcrumbs: [groceriesCrumb, { label: "Saved lists" }],
          actions: [addListAction(s)],
          overflowMenu: s.active ? listMenu(s) : undefined,
        }}
      />
      <div className="page-container">
        {s.lists.length > 1 ? (
          <Select value={s.activeId ?? undefined} onValueChange={s.setActiveId} allowInlineClear={false}>
            <SelectTrigger aria-label="Saved list" className="w-full min-w-0 lg:w-96">
              <SelectValue placeholder="Select a list" />
            </SelectTrigger>
            <SelectContent>
              {s.lists.map((l) => (
                <SelectItem key={l.id} value={l.id}>
                  {l.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
        <MockSavedListBody s={s} />
      </div>
      <MockSavedListDialogs s={s} />
    </>
  );
}

/**
 * Index → detail, like Past lists and All plans: Saved lists is a page of navigation rows; each
 * list is its own screen (`Groceries › Saved lists › Weekly basics`) with its own ⋯ menu, and
 * mobile Back returns to the index. List identity lives in the URL (`?list=`).
 */
export function V2IndexDetail() {
  const data = useDataState();
  return (
    <>
      <V2IndexDetailInner key={data} data={data} />
      <DataToggle states={SAVED_LIST_DATA_STATES} />
    </>
  );
}

function V2IndexDetailInner({ data }: { data: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const listId = params.get("list");
  const s = useMockSavedLists(listId, data);
  const base = `/proto/saved-lists-nav?v=2&data=${data}`;
  const query = params.get("q") ?? "";
  // Name match first; otherwise list the matching items so the row says why it's here.
  // List names only.
  const rows = s.lists.filter((list) => textMatches(query, list.name)).map((list) => ({ list }));
  const indexCrumb = { label: "Saved lists", href: base };

  const open = (id: string) => {
    s.setActiveId(id);
    router.push(`${base}&list=${id}`);
  };

  if (listId && s.active) {
    return (
      <>
        <TopbarConfigController
          config={{
            autosave: true,
            back: indexCrumb,
            breadcrumbs: [groceriesCrumb, indexCrumb, { label: s.active.name }],
            actions: [],
            overflowMenu: listMenu(s),
          }}
        />
        <div className="page-container">
          <MockSavedListBody s={s} />
        </div>
        <MockSavedListDialogs s={s} onDeleted={() => router.push(base)} />
      </>
    );
  }

  return (
    <>
      <TopbarConfigController
        config={{
          title: "Saved lists",
          back: groceriesCrumb,
          breadcrumbs: [groceriesCrumb, { label: "Saved lists" }],
          actions: [addListAction(s)],
        }}
      />
      <div className="page-container">
        {s.lists.length > 0 ? (
          // Catalog's filter-bar rhythm: pt-1 above, pb-4 (16px) to the rows; search is one column of four at lg.
          <div className="grid w-full grid-cols-1 gap-2 pt-1 pb-4 lg:grid-cols-4">
            <SearchInput placeholder="Search list names" className="w-full lg:col-span-1" />
          </div>
        ) : null}
        {query.trim() && rows.length === 0 ? <NoMatch noun="lists" /> : null}
        <ul className="flex flex-col gap-item">
          {rows.map(({ list: l }) => (
            <li key={l.id}>
              <Link
                href={`${base}&list=${l.id}`}
                onClick={(event) => {
                  event.preventDefault();
                  open(l.id);
                }}
                className="flex min-h-14 items-center justify-between gap-item rounded-md border border-border bg-card p-nest outline-none transition-colors hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 active:bg-muted/40"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate type-title text-foreground">{l.name}</span>
                  <span className="type-caption text-muted-foreground">{l.updated}</span>
                </span>
                <span className="flex shrink-0 items-center gap-item text-muted-foreground">
                  <span className="type-body tabular-nums">{itemCountLabel(l)}</span>
                  <ChevronRight className="size-4" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <MockSavedListDialogs s={s} onCreated={(id) => router.push(`${base}&list=${id}`)} />
    </>
  );
}

/**
 * Breadcrumb switcher, like Meal Plan's date-range crumb: the current list *is* the last crumb
 * and switching happens there. No in-page picker; New list lives in the ⋯ menu beside rename/delete.
 */
export function V3BreadcrumbSwitcher() {
  const s = useMockSavedLists();
  return (
    <>
      <TopbarConfigController
        config={{
          title: s.active?.name ?? "Saved lists",
          autosave: true,
          back: groceriesCrumb,
          breadcrumbs: [groceriesCrumb, { label: "Saved lists" }],
          leftContent: s.active ? (
            <span className="flex min-w-0 items-center gap-1.5 type-body text-foreground">
              <ChevronRight className="hidden size-3.5 shrink-0 text-muted-foreground md:block" aria-hidden />
              <BreadcrumbSwitcherSelect
                value={s.active.id}
                onValueChange={s.setActiveId}
                options={s.lists.map((l) => ({ id: l.id, label: l.name }))}
                placeholder="Choose a list"
                ariaLabel="Switch saved list"
              />
            </span>
          ) : undefined,
          actions: [],
          overflowMenu: s.active
            ? listMenu(s, [{ id: "new", label: "New list", icon: <Plus />, onSelect: () => s.setNameDialog("create") }])
            : undefined,
        }}
      />
      <div className="page-container">
        <MockSavedListBody s={s} />
      </div>
      <MockSavedListDialogs s={s} />
    </>
  );
}
