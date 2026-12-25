"use client";

import { GroceriesEditLibraryPanel } from "@/components/groceries/library/groceries-edit-library-panel";
import type { GroceriesEditCategoryOption, GroceriesEditIngredientOption, GroceriesEditShoppingItemOption } from "@/components/groceries/groceries-edit-types";
import type { IngredientListWithItems } from "@/lib/db/ingredient-lists";

export function SavedListsManager({
  lists,
  ingredients,
  shoppingItems,
  categories,
}: {
  lists: IngredientListWithItems[];
  ingredients: GroceriesEditIngredientOption[];
  shoppingItems: GroceriesEditShoppingItemOption[];
  categories: GroceriesEditCategoryOption[];
}) {
  return (
    <div className="page-container space-y-6">
      <GroceriesEditLibraryPanel
        lists={lists}
        ingredients={ingredients}
        shoppingItems={shoppingItems}
        categories={categories}
        chrome="page"
      />
    </div>
  );
}
