import { describe, expect, it } from "vitest";
import { mapShoppingItemCustomizations } from "./shopping-item-customization-mapping";

describe("shopping item customization migration", () => {
  it("copies populated public values once per distinct admin", () => {
    expect(mapShoppingItemCustomizations([
      { id: "soap", supermarketUrl: null, additionalInfo: "note", substitutionNote: null },
      { id: "empty", supermarketUrl: null, additionalInfo: null, substitutionNote: null },
    ], ["a", "b", "a"])).toEqual([
      { userId: "a", shoppingItemId: "soap", supermarketUrl: null, additionalInfo: "note", substitutionNote: null },
      { userId: "b", shoppingItemId: "soap", supermarketUrl: null, additionalInfo: "note", substitutionNote: null },
    ]);
  });
});
