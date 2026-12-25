import { notFound } from "next/navigation";
import { ShoppingItemForm } from "@/components/catalog/shopping-item-form";
import { getShoppingItem } from "@/lib/db/shopping-items";
import { getIngredientCategories } from "@/lib/db/ingredients";
import { getUnits } from "@/lib/db/units";
import { requireUser } from "@/lib/auth/session";
import { getIngredientIconOptions } from "@/components/ingredients/form/form-dependencies";

export async function ShoppingItemFormContainer({
  shoppingItemId,
}: {
  shoppingItemId?: string;
}) {
  const { id: userId, isAdmin } = await requireUser();
  const [categories, units, item, iconOptions] = await Promise.all([
    getIngredientCategories("SHOPPING_ITEM"),
    getUnits(),
    shoppingItemId ? getShoppingItem(userId, shoppingItemId) : null,
    getIngredientIconOptions(),
  ]);
  if (shoppingItemId && !item) notFound();
  return (
    <ShoppingItemForm
      categories={categories}
      units={units}
      item={item ?? undefined}
      iconOptions={iconOptions}
      isAdmin={isAdmin}
    />
  );
}
