"use client";

import { useMemo, useState } from "react";
import { LayoutList, Pencil, Plus, Share, Trash2 } from "lucide-react";
import { usePathname } from "next/navigation";
import { GroceriesShareDialog } from "@/components/groceries/groceries-share-dialog";
import { useGroceriesTopbarState } from "@/components/groceries/groceries-topbar-state-context";
import { TopbarConfigController } from "@/components/topbar-config";
import { ROUTES } from "@/lib/constants";

type GroceriesTopbarConfigProps = {
  planId: string;
  /** Same label as plan switcher / groceries list (e.g. "Jan 3 – Jan 9"). */
  planDateRangeLabel: string;
  /** True when the persisted list exists and has at least one item (matches prior “Edit groceries” gate). */
  canEdit: boolean;
  /** The list the Groceries tab opens on (mobile: no back button). */
  isTabRoot?: boolean;
};

/** Registers groceries top bar: plan switcher on view breadcrumb + Edit + overflow actions. */
export function GroceriesTopbarConfig({
  planId,
  planDateRangeLabel,
  canEdit,
  isTabRoot = false,
}: GroceriesTopbarConfigProps) {
  const pathname = usePathname();
  const isEditRoute = pathname.endsWith("/edit");
  const [shareOpen, setShareOpen] = useState(false);
  const { state } = useGroceriesTopbarState();

  const config = useMemo(() => {
    const actions = isEditRoute
      ? []
      : canEdit
        ? [
            {
              id: "edit-groceries",
              label: "Edit groceries",
              href: ROUTES.groceriesEdit(planId),
              variant: "outline" as const,
              size: "default" as const,
              icon: <Pencil />,
            },
          ]
        : [];

    const overflowMenu =
      isEditRoute || !canEdit
        ? undefined
        : {
            ariaLabel: "Groceries actions",
            items: [
              {
                id: "share-groceries",
                label: "Share",
                icon: <Share />,
                onSelect: () => setShareOpen(true),
              },
              {
                id: "edit-supermarket-layout",
                label: "Edit supermarket layout",
                icon: <LayoutList />,
                disabled: state.isEditSupermarketLayoutDisabled,
                onSelect: state.onEditSupermarketLayout,
              },
              {
                id: "create-supermarket-layout",
                label: "Create supermarket layout",
                icon: <Plus />,
                onSelect: state.onCreateSupermarketLayout,
              },
              {
                id: "delete-groceries-list",
                label: "Delete groceries list",
                icon: <Trash2 />,
                destructive: true,
                disabled: state.isDeleteDisabled || state.isDeleting,
                onSelect: state.onDeleteGroceriesList,
              },
            ],
          };

    // Older lists are reached through Past lists, so that's where back leads.
    const pastCrumb = isTabRoot ? [] : [{ label: "Past lists", href: ROUTES.groceriesPast }];
    const breadcrumbs = isEditRoute
      ? [
          { label: "Groceries", href: ROUTES.groceriesCurrent },
          ...pastCrumb,
          {
            label: planDateRangeLabel,
            href: ROUTES.groceriesView(planId),
          },
          { label: "Edit groceries" },
        ]
      : [
          { label: "Groceries", href: ROUTES.groceriesCurrent },
          ...pastCrumb,
          {
            label: planDateRangeLabel,
          },
        ];

    return {
      back: !isEditRoute && isTabRoot ? null : undefined,
      // Ticking items (view) and Saved lists edits (edit sidebar) save in the background.
      autosave: true,
      breadcrumbs,
      actions,
      overflowMenu,
    };
  }, [
    canEdit,
    isEditRoute,
    isTabRoot,
    planDateRangeLabel,
    planId,
    state.isDeleteDisabled,
    state.isDeleting,
    state.isEditSupermarketLayoutDisabled,
    state.onCreateSupermarketLayout,
    state.onDeleteGroceriesList,
    state.onEditSupermarketLayout,
  ]);

  return (
    <>
      <TopbarConfigController config={config} />
      {canEdit && !isEditRoute ? (
        <GroceriesShareDialog
          open={shareOpen}
          onOpenChange={setShareOpen}
          planId={planId}
        />
      ) : null}
    </>
  );
}
