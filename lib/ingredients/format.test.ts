import { describe, expect, it } from "vitest";
import { formatIngredientDescription, getIngredientDisplayName, getIngredientTitleParts } from "./format";

describe("getIngredientDisplayName", () => {
  it("returns name with brand in parentheses", () => {
    expect(getIngredientDisplayName("Chicken Breast", "Lidl")).toBe(
      "Chicken Breast (Lidl)",
    );
  });

  it("returns just name when brand is null", () => {
    expect(getIngredientDisplayName("Chicken Breast", null)).toBe(
      "Chicken Breast",
    );
  });

  it("returns name with descriptor before brand", () => {
    expect(getIngredientDisplayName("Edamame", "Tesco", "frozen")).toBe(
      "Edamame (frozen) (Tesco)",
    );
  });

  it("returns title parts for styled display", () => {
    expect(
      getIngredientTitleParts({
        name: "Chicken thighs",
        descriptor: "skinless",
      }),
    ).toEqual({
      name: "Chicken thighs",
      descriptor: "(skinless)",
      brand: null,
    });
  });
});

describe("formatIngredientDescription", () => {
  it.each([
    ["fresh", "milbona", "Fresh · Milbona"],
    ["  low-fat, smoked  ", "  Lidl  ", "Low-fat, smoked · Lidl"],
    [null, "ikea", "Ikea"],
    ["fresh", null, "Fresh"],
    ["émincé", "PROTEIN", "Émincé · PROTEIN"],
    ["0% fat", "iKEA", "0% Fat · IKEA"],
    [null, null, ""],
    ["   ", "\t", ""],
  ])("formats %s and %s for display", (descriptor, brand, expected) => {
    expect(formatIngredientDescription(descriptor, brand)).toBe(expected);
  });
});
