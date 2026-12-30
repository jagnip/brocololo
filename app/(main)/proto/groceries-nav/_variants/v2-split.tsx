"use client";

// PROTOTYPE — "Split by object": the layout control owns switching *and* managing layouts;
// the ⋯ menu keeps only actions on this grocery list; Completed becomes a plain switch.
import { useState } from "react";
import { ChevronDown, Pencil, Plus, Store } from "lucide-react";
import { TopbarConfigController } from "@/components/topbar-config";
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
import { SearchInput } from "@/components/search";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { CATEGORIES } from "../../_shared/mock-data";
import { MockGroceryDialogs, MockGroceryList, layoutLabel, useMockGroceries } from "../../_shared/mock-groceries";
import { DataToggle, useDataState } from "../../_shared/data-toggle";
import { SectionLinks, baseTopbar, listActions } from "./shared";

export function V2Split() {
  const data = useDataState();
  return (
    <>
      <V2SplitInner key={data} data={data} />
      <DataToggle />
      <DataToggle
        states={[
          { value: "current", label: "Rows: current" },
          { value: "catalog", label: "Rows: like Catalog" },
        ]}
        param="rows"
        label="Row style"
        bottom={108}
      />
    </>
  );
}

function V2SplitInner({ data }: { data: string }) {
  const g = useMockGroceries(data);
  const [showBought, setShowBought] = useState(false);
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const query = params.get("q") ?? "";
  const categoryId = params.get("category");
  // Searching asks "is it on the list?", so bought matches show (struck through) even when hidden.
  const mode = query.trim() || showBought ? "all" : "to-buy";
  // Only categories this list contains, in aisle order — same option shape as Catalog's filter.
  const categoryOptions = g.activeLayout.order
    .filter((id) => g.items.some((i) => i.categoryId === id))
    .map((id) => ({ value: id, label: CATEGORIES.find((c) => c.id === id)?.name ?? id }));
  const setCategory = (next: string | null) => {
    const nextParams = new URLSearchParams(params.toString());
    if (next) nextParams.set("category", next);
    else nextParams.delete("category");
    router.push(`${pathname}?${nextParams.toString()}`, { scroll: false });
  };

  return (
    <>
      <TopbarConfigController config={baseTopbar({ overflowMenu: { ariaLabel: "Grocery list actions", items: listActions(g) } })} />
      <SectionLinks />
      <div className="page-container">
        <div>
          {/* Catalog's filter grid: 2 columns below lg, 4 at lg. Phones: the supermarket gets a full row
              for its name, category + search share the next row, Show bought is a full-width settings row. */}
          <header className="grid grid-cols-2 items-center gap-2 pt-1 pb-4 lg:grid-cols-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="col-span-2 min-w-0 justify-start sm:col-span-1"
                  title={layoutLabel(g.activeLayout)}
                  aria-label={`Supermarket layout: ${layoutLabel(g.activeLayout)}`}
                >
                  <Store className="text-muted-foreground" aria-hidden />
                  <span className="min-w-0 truncate">{layoutLabel(g.activeLayout)}</span>
                  <ChevronDown className="ml-auto text-muted-foreground" aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-72 max-w-[calc(100vw-2rem)]">
                <DropdownMenuLabel className="type-overline">Supermarket layout</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={g.activeLayout.id} onValueChange={g.switchLayout}>
                  {g.layouts.map((l) => (
                    <DropdownMenuRadioItem key={l.id} value={l.id} className="pointer-coarse:min-h-11">
                      <span className="min-w-0 truncate">{layoutLabel(l)}</span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled={g.activeLayout.isBuiltIn}
                  onSelect={() => g.setLayoutDialog("edit")}
                  className="pointer-coarse:min-h-11"
                >
                  <Pencil aria-hidden />
                  Edit aisle order
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => g.setLayoutDialog("create")} className="pointer-coarse:min-h-11">
                  <Plus aria-hidden />
                  New layout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <SearchableSelect
              options={categoryOptions}
              value={categoryId}
              onValueChange={setCategory}
              placeholder="Category"
              searchPlaceholder="Search categories…"
              emptyLabel="No category found."
              allowClear
              clearLabel="Clear category filter"
              className="w-full"
            />
            <SearchInput placeholder="Search items" className="w-full" resetParamsOnChange={[]} />

            <label className="col-span-2 flex min-h-11 cursor-pointer items-center justify-between gap-3 type-body text-foreground sm:col-span-1 sm:justify-end">
              <span>
                Show bought <span className="tabular-nums text-muted-foreground">({g.boughtCount})</span>
              </span>
              <Switch checked={showBought} onCheckedChange={setShowBought} />
            </label>
          </header>
          <MockGroceryList g={g} mode={mode} query={query} categoryId={categoryId} />
        </div>
      </div>
      <MockGroceryDialogs g={g} />
    </>
  );
}
