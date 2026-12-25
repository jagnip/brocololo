import { describe, expect, it } from "vitest";
import {
  buildIngredientSearchSourceMap,
  ingredientsToSearchableSelectOptions,
} from "@/components/ingredients/ingredient-searchable-select-labels";
import type { GroceriesEditShoppingItemOption } from "@/components/groceries/groceries-edit-types";
import { shoppingItemsToSearchSources } from "./shopping-item-search-sources";

const item = {
  id: "tablets",
  name: "Washing machine tablets",
  brand: "Acme",
  descriptor: "Non-bio",
  icon: null,
  category: { id: "laundry", name: "Laundry", slug: "laundry", sortOrder: 12 },
} as unknown as GroceriesEditShoppingItemOption;

describe("shoppingItemsToSearchSources", () => {
  it("keys sources by option value so mixed pickers find their category", () => {
    const sources = shoppingItemsToSearchSources([item]);
    const [option] = ingredientsToSearchableSelectOptions(sources);

    expect(option.value).toBe("shopping-item:tablets");
    expect(buildIngredientSearchSourceMap(sources).get(option.value)).toMatchObject({
      name: "Washing machine tablets",
      category: { name: "Laundry" },
      descriptor: "Non-bio",
      brand: "Acme",
    });
    expect(option.searchText).toBe("Washing machine tablets Non-bio Acme Laundry");
  });
});
