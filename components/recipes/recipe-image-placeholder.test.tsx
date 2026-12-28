import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RecipeImagePlaceholder } from "./recipe-image-placeholder";

function renderedIconSrc(ui: React.ReactElement) {
  const { container } = render(ui);
  return container.querySelector("img")?.getAttribute("src");
}

describe("RecipeImagePlaceholder", () => {
  it("shows the broccoli icon for recipes without a photo", () => {
    expect(renderedIconSrc(<RecipeImagePlaceholder showLabel={false} />)).toBe(
      "/icons/ingredients/broccoli.svg",
    );
  });

  it("shows the custom meal icon for custom meals", () => {
    expect(
      renderedIconSrc(
        <RecipeImagePlaceholder showLabel={false} variant="custom-meal" />,
      ),
    ).toBe("/icons/ingredients/custom-meal.svg");
  });
});
