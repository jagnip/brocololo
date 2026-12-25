import IngredientFormContainer from "@/components/ingredients/form/form-container";
import { ROUTES } from "@/lib/constants";

export default async function EditCatalogIngredientPage({ params }: { params: Promise<{ ingredient: string }> }) {
  const { ingredient } = await params;
  return <div className="page-container"><IngredientFormContainer ingredientSlug={ingredient} listRoute={ROUTES.catalogIngredients} /></div>;
}
