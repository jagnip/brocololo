import type { IngredientSearchSelectSource } from "@/components/ingredients/ingredient-searchable-select-labels";
import type { GroceriesEditShoppingItemOption } from "@/components/groceries/groceries-edit-types";

/** Option-value prefix that keeps Shopping items distinct from ingredient IDs. */
export const SHOPPING_ITEM_OPTION_PREFIX = "shopping-item:";

/**
 * Shapes Shopping items like ingredient search sources, keyed by their option
 * value, so mixed pickers render the same category · descriptor · brand line.
 */
export function shoppingItemsToSearchSources(
  items: GroceriesEditShoppingItemOption[],
): IngredientSearchSelectSource[] {
  return items.map((item) => ({
    id: `${SHOPPING_ITEM_OPTION_PREFIX}${item.id}`,
    name: item.name,
    brand: item.brand,
    descriptor: item.descriptor,
    icon: item.icon,
    category: item.category,
  }));
}
