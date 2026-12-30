"use client";

// PROTOTYPE — picker (directions) + screen toggle for /proto/list-filters.
import { DataToggle, useDataState } from "../_shared/data-toggle";
import { ProtoHarness } from "../_shared/picker";
import type { FilterVariant } from "./filters";
import { CatalogScreen, GroceriesScreen, SavedListScreen } from "./screens";

const SCREENS = [
  { value: "groceries", label: "Groceries list" },
  { value: "saved", label: "Saved list" },
  { value: "catalog", label: "Catalog" },
] as const;

function Screen({ variant }: { variant: FilterVariant }) {
  const screen = useDataState("screen", "groceries");
  const body =
    screen === "catalog" ? (
      <CatalogScreen variant={variant} />
    ) : screen === "saved" ? (
      <SavedListScreen variant={variant} />
    ) : (
      <GroceriesScreen variant={variant} />
    );
  return (
    <>
      <div key={screen}>{body}</div>
      <DataToggle states={SCREENS} param="screen" label="Screen" />
    </>
  );
}

export function ListFiltersHarness() {
  return (
    <ProtoHarness
      variants={[
        { name: "Category select", render: () => <Screen variant="select" /> },
        { name: "Filter chips", render: () => <Screen variant="chips" /> },
        { name: "Jump chips", render: () => <Screen variant="jump" /> },
      ]}
    />
  );
}
