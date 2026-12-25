import IngredientFormContainer from "@/components/ingredients/form/form-container";
import { ROUTES } from "@/lib/constants";

export default function CreateCatalogIngredientPage() {
  return <div className="page-container"><IngredientFormContainer listRoute={ROUTES.catalogIngredients} /></div>;
}
