"use client";

// PROTOTYPE — picker wiring for /proto/saved-lists-nav.
import { ProtoHarness } from "../_shared/picker";
import { V1Current, V2IndexDetail, V3BreadcrumbSwitcher } from "./_variants";

export function SavedListsNavHarness() {
  return (
    <ProtoHarness
      variants={[
        { name: "Current", render: () => <V1Current /> },
        { name: "Index → detail", render: () => <V2IndexDetail /> },
        { name: "Breadcrumb switcher", render: () => <V3BreadcrumbSwitcher /> },
      ]}
    />
  );
}
