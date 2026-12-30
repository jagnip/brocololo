import { describe, expect, it } from "vitest";
import { matchesGroceryFilters, matchesGroceryName } from "./list-filters";

describe("grocery filters", () => {
  it("matches names without case or accent differences", () => {
    expect(matchesGroceryName("Jalapeño", " JALAPENO ")).toBe(true);
    expect(matchesGroceryName("Milk", "soup")).toBe(false);
  });

  it("reveals bought items for searches and respects category", () => {
    const item = { displayLabel: "Jalapeño", category: { id: "produce" }, purchased: true };
    expect(matchesGroceryFilters(item, { categoryId: "", query: "", showBought: false })).toBe(false);
    expect(matchesGroceryFilters(item, { categoryId: "produce", query: "jalapeno", showBought: false })).toBe(true);
    expect(matchesGroceryFilters(item, { categoryId: "dairy", query: "jalapeno", showBought: true })).toBe(false);
  });
});
