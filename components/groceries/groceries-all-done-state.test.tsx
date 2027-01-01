import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GroceriesAllDoneState } from "./groceries-all-done-state";

describe("GroceriesAllDoneState", () => {
  it("announces completion and lets the user show bought items", () => {
    const onShowBought = vi.fn();
    render(<GroceriesAllDoneState onShowBought={onShowBought} />);
    expect(screen.getByRole("status")).toHaveTextContent("Everything's bought");
    fireEvent.click(screen.getByRole("button", { name: "Show bought" }));
    expect(onShowBought).toHaveBeenCalledTimes(1);
  });
});
