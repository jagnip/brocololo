import { SavedListsManager } from "@/components/groceries/library/saved-lists-manager";
import { requireUser } from "@/lib/auth/session";
import { getIngredientLists } from "@/lib/db/ingredient-lists";
import { getGroceryCategories, getIngredients } from "@/lib/db/ingredients";
import { getShoppingItems } from "@/lib/db/shopping-items";

export default async function SavedListsPage() {
  const { id: userId } = await requireUser();
  const [lists, ingredients, shoppingItems, categories] = await Promise.all([
    getIngredientLists(userId),
    getIngredients(userId),
    getShoppingItems(userId),
    getGroceryCategories(),
  ]);

  return <SavedListsManager lists={lists} ingredients={ingredients} shoppingItems={shoppingItems} categories={categories} />;
}
