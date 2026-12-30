"use client";

// PROTOTYPE — shared top bar + section links for /proto/groceries-nav variants.
import { History, List, Pencil, Share, Trash2 } from "lucide-react";
import type { TopbarConfig, TopbarOverflowMenuItem } from "@/components/context/topbar-context";
import { MobileSectionLinks } from "@/components/mobile-section-links";
import { ROUTES } from "@/lib/constants";
import { PLAN_LABEL } from "../../_shared/mock-data";
import type { MockGroceries } from "../../_shared/mock-groceries";

export function baseTopbar(overrides: Partial<TopbarConfig> = {}): TopbarConfig {
  return {
    back: null,
    autosave: true,
    breadcrumbs: [{ label: "Groceries", href: ROUTES.groceriesCurrent }, { label: PLAN_LABEL }],
    actions: [
      {
        id: "edit-groceries",
        label: "Edit groceries",
        onClick: () => undefined,
        variant: "outline",
        size: "default",
        icon: <Pencil />,
      },
    ],
    ...overrides,
  };
}

/** List-only actions: what you do *to this grocery list*. */
export function listActions(g: MockGroceries): TopbarOverflowMenuItem[] {
  return [
    { id: "share", label: "Share", icon: <Share />, onSelect: () => g.setShareOpen(true) },
    { id: "delete", label: "Delete groceries list", icon: <Trash2 />, destructive: true, onSelect: () => g.setDeleteOpen(true) },
  ];
}

export function SectionLinks() {
  return (
    <MobileSectionLinks
      links={[
        { href: ROUTES.groceriesPast, label: "Past lists", icon: <History /> },
        { href: ROUTES.savedLists, label: "Saved lists", icon: <List /> },
      ]}
    />
  );
}
