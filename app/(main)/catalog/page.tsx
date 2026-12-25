import { CatalogTopbar } from "@/components/catalog/catalog-topbar";
import { ShoppingItemsList } from "@/components/catalog/shopping-items-list";
import { IngredientsFilterBar } from "@/components/ingredients/ingredients-filter-bar";
import { IngredientsPageContainer } from "@/components/ingredients/ingredients-page-container";
import { requireUser } from "@/lib/auth/session";
import {
  getShoppingItemCategories,
  getShoppingItems,
} from "@/lib/db/shopping-items";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; view?: string }>;
}) {
  const params = await searchParams;
  if (params.view !== "shopping-items") {
    return (
      <div className="page-container">
        <CatalogTopbar />
        <IngredientsPageContainer
          q={params.q}
          categorySlug={params.category}
        />
      </div>
    );
  }

  const { id: userId } = await requireUser();
  const [items, categories] = await Promise.all([
    getShoppingItems(userId, {
      q: params.q,
      categorySlug: params.category,
    }),
    getShoppingItemCategories(),
  ]);

  return (
    <div className="page-container">
      <CatalogTopbar />
      <div className="group">
        <IngredientsFilterBar
          categories={categories}
          selectedSlug={params.category}
          searchPlaceholder="Search shopping items"
        />
        <ShoppingItemsList items={items} />
      </div>
    </div>
  );
}
