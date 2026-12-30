import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { EditableCaloriesField } from "./editable-calories-field";

it("exposes the active target state and forwards edits", () => {
  const onChange = vi.fn();
  const { rerender } = render(<EditableCaloriesField value={null} placeholder="250" ariaLabel="Calories" onChange={onChange} />);
  const input = screen.getByRole("spinbutton", { name: "Calories" });
  expect(input).toHaveAttribute("data-active-target", "false");
  fireEvent.change(input, { target: { value: "300" } });
  expect(onChange).toHaveBeenCalledWith("300");
  rerender(<EditableCaloriesField value={300} placeholder="250" ariaLabel="Calories" onChange={onChange} />);
  expect(input).toHaveAttribute("data-active-target", "true");
});
