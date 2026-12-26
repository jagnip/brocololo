import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  LogIngredientRows,
  type LogIngredientEditorRow,
  type LogIngredientOption,
} from "./log-ingredient-rows";

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// Cmdk uses browser APIs that jsdom does not implement.
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = ResizeObserverMock;
}
if (!HTMLElement.prototype.scrollIntoView) {
  HTMLElement.prototype.scrollIntoView = () => {};
}
if (!HTMLElement.prototype.scrollTo) {
  HTMLElement.prototype.scrollTo = () => {};
}

const ingredientOptions: LogIngredientOption[] = [
  {
    id: "oats",
    name: "Organic extra-long rolled oats",
    brand: "Pantry",
    defaultUnitId: "g",
    calories: 380,
    proteins: 13,
    fats: 7,
    carbs: 68,
    unitConversions: [
      {
        unitId: "g",
        gramsPerUnit: 1,
        unitName: "g",
        unitNamePlural: null,
      },
      {
        unitId: "cup",
        gramsPerUnit: 80,
        unitName: "cup",
        unitNamePlural: "cups",
      },
    ],
  },
];

function ControlledRows({
  initialRows,
  onChange,
}: {
  initialRows: LogIngredientEditorRow[];
  onChange: (rows: LogIngredientEditorRow[]) => void;
}) {
  const [rows, setRows] = useState(initialRows);

  return (
    <LogIngredientRows
      rows={rows}
      ingredientOptions={ingredientOptions}
      onChange={(nextRows) => {
        setRows(nextRows);
        onChange(nextRows);
      }}
    />
  );
}

describe("LogIngredientRows", () => {
  it("defaults the unit, focuses the selected amount, and clears a selection", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const rows: LogIngredientEditorRow[] = [
      { key: "first", ingredientId: null, unitId: null, amount: null },
    ];
    const { rerender } = render(
      <LogIngredientRows
        rows={rows}
        ingredientOptions={ingredientOptions}
        onChange={onChange}
      />,
    );

    await user.click(screen.getByText("Select ingredient..."));
    await user.type(
      screen.getByPlaceholderText("Search ingredient..."),
      "Organic extra-long rolled oats",
    );
    await user.click(screen.getByText("Organic extra-long rolled oats"));

    await waitFor(() => expect(screen.getByRole("spinbutton")).toHaveFocus());
    expect(onChange).toHaveBeenLastCalledWith([
      { key: "first", ingredientId: "oats", unitId: "g", amount: null },
    ]);

    rerender(
      <LogIngredientRows
        rows={[{ key: "first", ingredientId: "oats", unitId: "g", amount: 50 }]}
        ingredientOptions={ingredientOptions}
        onChange={onChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Clear ingredient" }));

    expect(onChange).toHaveBeenLastCalledWith([
      { key: "first", ingredientId: null, unitId: null, amount: null },
    ]);
  });

  it("retains row keys while typing and removes only the requested row", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const rows: LogIngredientEditorRow[] = [
      { key: "first", ingredientId: "oats", unitId: "g", amount: 10 },
      { key: "second", ingredientId: "oats", unitId: "g", amount: 20 },
    ];

    render(<ControlledRows initialRows={rows} onChange={onChange} />);

    await user.clear(screen.getAllByRole("spinbutton")[0]!);
    await user.type(screen.getAllByRole("spinbutton")[0]!, "15");

    expect(onChange).toHaveBeenLastCalledWith([
      { key: "first", ingredientId: "oats", unitId: "g", amount: 15 },
      { key: "second", ingredientId: "oats", unitId: "g", amount: 20 },
    ]);

    await user.click(
      screen.getAllByRole("button", { name: "Remove ingredient row" })[1]!,
    );
    expect(onChange).toHaveBeenLastCalledWith([
      { key: "first", ingredientId: "oats", unitId: "g", amount: 15 },
    ]);
  });
});
