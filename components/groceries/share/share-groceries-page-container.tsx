import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GroceriesPersistedList } from "@/components/groceries/groceries-persisted-list";
import { ShareGroceriesHeader } from "@/components/groceries/share/share-groceries-header";
import { getShoppingListById } from "@/lib/db/shopping-list";
import { resolvePublicShare } from "@/lib/db/shopping-list-share";
import { formatDateRangeLabel } from "@/lib/format-date-range-label";
import { formatShareDateRange } from "@/lib/format-share-date-range";
import { PRIVATE_LINK_METADATA, buildSharePreviewMetadata } from "@/lib/share-preview";

type ShareGroceriesPageContainerProps = {
  token: string;
};

/** Preview for a pasted link: "Grocery list" with the plan's dates, or nothing for a dead link. */
export async function getShareGroceriesMetadata(token: string): Promise<Metadata> {
  const share = await resolvePublicShare(token);
  if (!share) {
    return PRIVATE_LINK_METADATA;
  }
  const list = await getShoppingListById(share.shoppingListId);
  if (!list || list.items.length === 0) {
    return PRIVATE_LINK_METADATA;
  }
  return {
    ...PRIVATE_LINK_METADATA,
    ...(await buildSharePreviewMetadata({
      title: "Grocery list",
      description: formatShareDateRange(new Date(share.planStartDate), new Date(share.planEndDate)),
    })),
  };
}

export async function ShareGroceriesPageContainer({
  token,
}: ShareGroceriesPageContainerProps) {
  const share = await resolvePublicShare(token);
  if (!share) {
    notFound();
  }

  const list = await getShoppingListById(share.shoppingListId);
  if (!list || list.items.length === 0) {
    notFound();
  }

  const dateRangeLabel = formatDateRangeLabel(
    new Date(share.planStartDate),
    new Date(share.planEndDate),
  );

  return (
    <>
      <ShareGroceriesHeader dateRangeLabel={dateRangeLabel} />
      <div className="page-container space-y-8 py-8">
        <GroceriesPersistedList list={list} shareToken={token} />
      </div>
    </>
  );
}
