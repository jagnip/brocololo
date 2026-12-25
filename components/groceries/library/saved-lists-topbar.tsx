"use client";

import { useMemo } from "react";
import { BreadcrumbSwitcherSelect } from "@/components/breadcrumb-switcher-select";
import type { TopbarConfig } from "@/components/context/topbar-context";
import { TopbarConfigController } from "@/components/topbar-config";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

type SavedListsTopbarProps = {
  lists: Array<{ id: string; name: string }>;
  activeListId: string | null;
  onActiveListChange: (listId: string) => void;
  onCreate: () => void;
  onRename: () => void;
  onDelete: () => void;
};

/** Saved lists top bar: `List library › <list switcher>` plus Add list and a list actions menu. */
export function SavedListsTopbar({
  lists,
  activeListId,
  onActiveListChange,
  onCreate,
  onRename,
  onDelete,
}: SavedListsTopbarProps) {
  const config = useMemo<TopbarConfig>(() => {
    const activeList = lists.find((list) => list.id === activeListId) ?? null;
    const options = lists.map((list) => ({ id: list.id, label: list.name }));

    return {
      // Custom trail: the shared Breadcrumbs select only supports plan navigation.
      leftContent: (
        <Breadcrumb className="min-w-0">
          <BreadcrumbList>
            {activeList ? (
              <>
                <BreadcrumbItem className="shrink-0">List library</BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem className="min-w-0">
                  {options.length > 1 ? (
                    <BreadcrumbSwitcherSelect
                      value={activeList.id}
                      onValueChange={onActiveListChange}
                      options={options}
                      placeholder={activeList.name}
                      ariaLabel="Switch saved list"
                    />
                  ) : (
                    <BreadcrumbPage className="block min-w-0 truncate">
                      {activeList.name}
                    </BreadcrumbPage>
                  )}
                </BreadcrumbItem>
              </>
            ) : (
              <BreadcrumbItem>
                <BreadcrumbPage>List library</BreadcrumbPage>
              </BreadcrumbItem>
            )}
          </BreadcrumbList>
        </Breadcrumb>
      ),
      // Mirrors Groceries: primary action button, then a ⋯ menu for list management.
      actions: [
        {
          id: "add-saved-list",
          label: "Add list",
          onClick: onCreate,
          variant: "outline" as const,
          size: "default" as const,
        },
      ],
      overflowMenu: activeList
        ? {
            ariaLabel: "Saved list actions",
            items: [
              { id: "rename-saved-list", label: "Rename list", onSelect: onRename },
              {
                id: "delete-saved-list",
                label: "Delete list",
                destructive: true,
                onSelect: onDelete,
              },
            ],
          }
        : undefined,
    };
  }, [activeListId, lists, onActiveListChange, onCreate, onDelete, onRename]);

  return <TopbarConfigController config={config} />;
}
