import { requireUser } from "@/lib/auth/session";
import { getGroceryCategories, getGramsUnit } from "@/lib/db/ingredients";
import { getUnits } from "@/lib/db/units";
import { getIngredientIconOptions } from "@/components/ingredients/form/form-dependencies";
import { CatalogCreateForm } from "@/components/catalog/catalog-create-form";

export default async function CreateCatalogItemPage() {
  const [user, categories, units, grams, iconOptions] = await Promise.all([
    requireUser(), getGroceryCategories(), getUnits(), getGramsUnit(), getIngredientIconOptions(),
  ]);
  if (!grams) throw new Error("Required unit 'g' is missing from database");

  return <div className="page-container"><CatalogCreateForm categories={categories} units={units} gramsUnitId={grams.id} iconOptions={iconOptions} isAdmin={user.isAdmin} /></div>;
}
