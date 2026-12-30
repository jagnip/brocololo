"use client";

// PROTOTYPE — "To buy / Bought views": completion becomes two peer views of the list in the
// header sub-bar (ViewTabs, like Day/Summary). Layout is a fused selector + edit action
// (the documented Selector-with-edit-action pattern); creating a layout happens inside the
// selector's search ("Create “Aldi”"). ⋯ keeps list actions only.
import { useMemo, useState } from "react";
import { Pencil } from "lucide-react";
import { TopbarConfigController } from "@/components/topbar-config";
import { Label } from "@/components/ui/label";
import { SearchableSelectWithAction } from "@/components/ui/searchable-select-with-action";
import { ViewTabs } from "@/components/view-tabs";
import { MockGroceryDialogs, MockGroceryList, layoutLabel, useMockGroceries } from "../../_shared/mock-groceries";
import { CATEGORIES } from "../../_shared/mock-data";
import { SectionLinks, baseTopbar, listActions } from "./shared";

type View = "to-buy" | "bought";

export function V4Views() {
  const g = useMockGroceries();
  const [view, setView] = useState<View>("to-buy");

  const subNav = useMemo(
    () => (
      <ViewTabs<View>
        aria-label="Grocery list view"
        value={view}
        onValueChange={setView}
        options={[
          { value: "to-buy", label: `To buy (${g.toBuyCount})` },
          { value: "bought", label: `Bought (${g.boughtCount})` },
        ]}
      />
    ),
    [view, g.toBuyCount, g.boughtCount],
  );

  return (
    <>
      <TopbarConfigController
        config={baseTopbar({ subNav, overflowMenu: { ariaLabel: "Grocery list actions", items: listActions(g) } })}
      />
      <SectionLinks />
      <div className="page-container space-y-8 py-8">
        <div className="space-y-6">
          <header className="flex flex-col gap-2 sm:w-96">
            <Label htmlFor="proto-layout-select">Aisle order</Label>
            <SearchableSelectWithAction
              options={g.layouts.map((l) => ({ value: l.id, label: layoutLabel(l) }))}
              value={g.activeLayout.id}
              onValueChange={(next) => next && g.switchLayout(next)}
              placeholder="Choose a layout"
              searchPlaceholder="Search or name a new layout"
              emptyLabel="No layout found."
              allowClear={false}
              onCreateOption={(term) =>
                g.saveLayout({ id: null, name: term.trim() || "New layout", order: CATEGORIES.map((c) => c.id) })
              }
              createOptionLabel={(term) => `Create “${term}”`}
              actionAriaLabel="Edit aisle order"
              actionIcon={<Pencil />}
              actionDisabled={g.activeLayout.isBuiltIn}
              onActionClick={() => g.setLayoutDialog("edit")}
            />
          </header>
          <MockGroceryList g={g} mode={view} />
        </div>
      </div>
      <MockGroceryDialogs g={g} />
    </>
  );
}
