import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GroceriesShowCompletedSwitch } from "./groceries-show-completed-switch";

describe("GroceriesShowCompletedSwitch", () => {
  it("shows the bought count and toggles the setting", () => {
    const onCheckedChange = vi.fn();
    render(<GroceriesShowCompletedSwitch checked={false} count={3} onCheckedChange={onCheckedChange} />);

    const control = screen.getByRole("switch", { name: "Show bought (3)" });
    expect(control).not.toBeChecked();
    fireEvent.click(control);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });
});
