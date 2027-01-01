import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { GroceriesEditLibraryRow } from "./groceries-edit-library-row";

describe("GroceriesEditLibraryRow", () => {
  const baseProps = {
    ingredientId: "ing-1",
    ingredientSlug: "banana",
    ingredientName: "Banana",
    ingredientSupermarketUrl: null,
    ingredientDescriptor: null,
    ingredientBrand: null,
    onAddToGroceries: vi.fn(),
    onEditIngredientRequested: vi.fn(),
    onRemoveFromList: vi.fn(),
  };

  it("links ingredient name to the ingredient edit page", () => {
    render(<GroceriesEditLibraryRow {...baseProps} />);

    const link = screen.getByRole("link", { name: "Banana" });
    expect(link).toHaveAttribute("href", "/catalog/ingredients/banana/edit");
  });

  it("shows description and brand below the linked name", () => {
    render(<GroceriesEditLibraryRow {...baseProps} ingredientDescriptor="ripe" ingredientBrand="Local farm" />);
    expect(screen.getByRole("link", { name: "Banana" })).toBeInTheDocument();
    expect(screen.getByText("Ripe · Local farm", { exact: true })).toBeInTheDocument();
  });

  it("does not show a supermarket external-link icon when url is missing", () => {
    render(<GroceriesEditLibraryRow {...baseProps} />);

    expect(
      screen.queryByRole("link", { name: "Open Banana in supermarket" }),
    ).not.toBeInTheDocument();
  });

  it("shows a supermarket external-link icon next to the name when url is set", () => {
    render(
      <GroceriesEditLibraryRow
        {...baseProps}
        ingredientSupermarketUrl="https://shop.example/banana"
      />,
    );

    const link = screen.getByRole("link", { name: "Open Banana in supermarket" });
    expect(link).toHaveAttribute("href", "https://shop.example/banana");
  });

  it("shows the ingredient icon in the side panel and the page variant", () => {
    const { rerender } = render(
      <GroceriesEditLibraryRow {...baseProps} ingredientIcon="banana.svg" />,
    );
    expect(screen.getByRole("img", { name: "Banana" })).toHaveAttribute(
      "src",
      "/icons/ingredients/banana.svg",
    );

    rerender(
      <GroceriesEditLibraryRow {...baseProps} ingredientIcon="banana.svg" pageVariant />,
    );
    expect(screen.getByRole("img", { name: "Banana" })).toHaveAttribute(
      "src",
      "/icons/ingredients/banana.svg",
    );
  });

  it("opens overflow menu with edit and remove actions", async () => {
    const user = userEvent.setup();
    render(<GroceriesEditLibraryRow {...baseProps} />);

    await user.click(screen.getByRole("button", { name: "Actions for Banana" }));

    expect(screen.getByRole("menuitem", { name: "Edit ingredient" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Remove from list" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Remove Banana from list" }),
    ).not.toBeInTheDocument();
  });

  it("fires edit and remove callbacks from the overflow menu", async () => {
    const user = userEvent.setup();
    const onEditIngredientRequested = vi.fn();
    const onRemoveFromList = vi.fn();

    render(
      <GroceriesEditLibraryRow
        {...baseProps}
        onEditIngredientRequested={onEditIngredientRequested}
        onRemoveFromList={onRemoveFromList}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Actions for Banana" }));
    await user.click(screen.getByRole("menuitem", { name: "Edit ingredient" }));
    expect(onEditIngredientRequested).toHaveBeenCalledWith("ing-1");

    await user.click(screen.getByRole("button", { name: "Actions for Banana" }));
    await user.click(screen.getByRole("menuitem", { name: "Remove from list" }));
    expect(onRemoveFromList).toHaveBeenCalledWith("ing-1");
  });
});
