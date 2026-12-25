import { notFound } from "next/navigation";
import { GroceriesEditList } from "@/components/groceries/groceries-edit-list";
import { getIngredientFormDependencies } from "@/components/ingredients/form/form-dependencies";
import { getIngredientLists } from "@/lib/db/ingredient-lists";
import { getGroceryCategories, getIngredients } from "@/lib/db/ingredients";
import { getShoppingListByPlanId } from "@/lib/db/shopping-list";
import { getShoppingItems } from "@/lib/db/shopping-items";
import { getUnits } from "@/lib/db/units";
import { requireUser } from "@/lib/auth/session";

export default async function GroceriesEditPage({
  params,
}: {
  params: Promise<{ planId: string }>;
}) {
  const { planId } = await params;
  const { id: userId, isAdmin } = await requireUser();

  const [list, ingredients, shoppingItems, categories, units, ingredientLists, ingredientFormDependencies] =
    await Promise.all([
      getShoppingListByPlanId(userId, planId),
      getIngredients(userId),
      getShoppingItems(userId),
      getGroceryCategories(),
      getUnits(),
      getIngredientLists(userId),
      getIngredientFormDependencies(),
    ]);

  if (!list) {
    notFound();
  }

  return (
    <div className="min-w-0 w-full max-w-full pb-gutter pt-0">
      <GroceriesEditList
        list={list}
        ingredients={ingredients}
        shoppingItems={shoppingItems}
        categories={categories}
        units={units}
        ingredientLists={ingredientLists}
        ingredientFormDependencies={ingredientFormDependencies}
        isAdmin={isAdmin}
      />
    </div>
  );
}
