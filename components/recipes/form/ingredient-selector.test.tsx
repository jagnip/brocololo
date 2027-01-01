import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { createMockIngredient } from "@/lib/tests/test-helpers";
import type { CreateRecipeFormValues, RecipeIngredientInputType } from "@/lib/validations/recipe";
import { IngredientSelector } from "./ingredient-selector";

if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
if (!HTMLElement.prototype.scrollIntoView) HTMLElement.prototype.scrollIntoView = () => {};
if (!HTMLElement.prototype.scrollTo) HTMLElement.prototype.scrollTo = () => {};

function TestSelector() {
  const form = useForm<CreateRecipeFormValues>();
  const [value, setValue] = useState<RecipeIngredientInputType[]>([]);

  return (
    <FormProvider {...form}>
      <IngredientSelector
        ingredients={[createMockIngredient()]}
        familyMembers={[]}
        audienceMemberIds={[]}
        servings={1}
        groups={[]}
        value={value}
        onGroupsChange={() => {}}
        onChange={setValue}
      />
    </FormProvider>
  );
}

describe("IngredientSelector focus", () => {
  it("focuses the selected row's amount after choosing an ingredient", async () => {
    const user = userEvent.setup();
    render(<TestSelector />);

    await user.click(screen.getByRole("button", { name: "Add ingredient" }));
    await user.click(screen.getByRole("button", { name: "Add ingredient" }));
    await user.click(screen.getAllByText("Select ingredient…")[1]!);
    await user.click(screen.getByRole("option", { name: /chicken breast/i }));

    const amounts = screen.getAllByPlaceholderText("Amount");
    expect(amounts[0]).toBeDisabled();
    await waitFor(() => expect(amounts[1]).toHaveFocus());
    await user.type(amounts[1]!, "25");
    expect(amounts[1]).toHaveValue(25);
  });
});
