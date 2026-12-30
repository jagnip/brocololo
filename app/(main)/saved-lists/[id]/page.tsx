import { notFound } from "next/navigation";
import { SavedListDetail } from "@/components/groceries/library/saved-list-detail";
import { requireUser } from "@/lib/auth/session";
import { getIngredientLists } from "@/lib/db/ingredient-lists";
import { getGroceryCategories, getIngredients } from "@/lib/db/ingredients";
import { getShoppingItems } from "@/lib/db/shopping-items";

export default async function SavedListPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { id: userId } = await requireUser();
  const lists = await getIngredientLists(userId);
  const list = lists.find((entry) => entry.id === id);
  if (!list) notFound();
  const [ingredients, shoppingItems, categories] = await Promise.all([getIngredients(userId), getShoppingItems(userId), getGroceryCategories()]);
  return <SavedListDetail list={list} ingredients={ingredients} shoppingItems={shoppingItems} categories={categories} />;
}
