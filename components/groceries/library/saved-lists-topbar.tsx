"use client";

import { useMemo } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { TopbarConfig } from "@/components/context/topbar-context";
import { TopbarConfigController } from "@/components/topbar-config";
import { ROUTES } from "@/lib/constants";

type SavedListsTopbarProps = {
  hasActiveList: boolean;
  onCreate: () => void;
  onRename: () => void;
  onDelete: () => void;
};

/** Saved lists top bar: `Groceries › Saved lists` plus Add list and a list actions menu. */
export function SavedListsTopbar({
  hasActiveList,
  onCreate,
  onRename,
  onDelete,
}: SavedListsTopbarProps) {
  const config = useMemo<TopbarConfig>(() => {
    return {
      title: "Saved lists",
      autosave: true,
      back: { label: "Groceries", href: ROUTES.groceriesCurrent },
      // Static trail: the list itself is picked in the page, not in the breadcrumb.
      breadcrumbs: [
        { label: "Groceries", href: ROUTES.groceriesCurrent },
        { label: "Saved lists" },
      ],
      // Mirrors Groceries: primary action button, then a ⋯ menu for list management.
      actions: [
        {
          id: "add-saved-list",
          label: "Add list",
          onClick: onCreate,
          variant: "outline" as const,
          size: "default" as const,
          icon: <Plus />,
        },
      ],
      overflowMenu: hasActiveList
        ? {
            ariaLabel: "Saved list actions",
            items: [
              { id: "rename-saved-list", label: "Rename list", icon: <Pencil />, onSelect: onRename },
              {
                id: "delete-saved-list",
                label: "Delete list",
                icon: <Trash2 />,
                destructive: true,
                onSelect: onDelete,
              },
            ],
          }
        : undefined,
    };
  }, [hasActiveList, onCreate, onDelete, onRename]);

  return <TopbarConfigController config={config} />;
}
