import { CatalogTopbar } from "@/components/catalog/catalog-topbar";
import { CatalogList } from "@/components/catalog/catalog-list";
import { IngredientsFilterBar } from "@/components/ingredients/ingredients-filter-bar";
import { requireUser } from "@/lib/auth/session";
import { getGroceryCategories } from "@/lib/db/ingredients";
import { getCatalogPage } from "@/lib/db/catalog";
import { redirect } from "next/navigation";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; view?: string }>;
}) {
  const params = await searchParams;
  if (params.view === "shopping-items") redirect("/catalog");

  const { id: userId, isAdmin } = await requireUser();
  const [data, categories] = await Promise.all([
    getCatalogPage({ userId,
      q: params.q,
      categorySlug: params.category,
    }),
    getGroceryCategories(),
  ]);

  return (
    <div className="page-container">
      <CatalogTopbar />
      <div className="group">
        <IngredientsFilterBar
          categories={categories}
          selectedSlug={params.category}
          searchPlaceholder="Search items"
        />
        <CatalogList key={JSON.stringify([params.q, params.category])} initialData={data} isAdmin={isAdmin} q={params.q} categorySlug={params.category} />
      </div>
    </div>
  );
}
