import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  getLogIngredientRowError,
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

    await user.click(screen.getByText("Select ingredient…"));
    await user.type(
      screen.getByPlaceholderText("Search ingredient…"),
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

describe("row errors", () => {
  const blank: LogIngredientEditorRow = { key: "a", ingredientId: null, unitId: null, amount: null };
  const renderWithErrors = (row: LogIngredientEditorRow) =>
    render(
      <LogIngredientRows
        rows={[row]}
        ingredientOptions={ingredientOptions}
        onChange={vi.fn()}
        rowError={getLogIngredientRowError}
      />,
    );

  it.each([
    { name: "no ingredient and no amount", row: blank, invalid: ["ingredient", "amount"], message: "Select an ingredient and an amount" },
    { name: "no ingredient, valid amount", row: { ...blank, amount: 5 }, invalid: ["ingredient"], message: "Select an ingredient" },
    { name: "ingredient and a zero amount", row: { ...blank, ingredientId: "oats", unitId: "g", amount: 0 }, invalid: ["amount"], message: "Enter an amount greater than 0" },
    { name: "ingredient and no unit", row: { ...blank, ingredientId: "oats", amount: 5 }, invalid: ["unit"], message: "Select a unit" },
    { name: "ingredient, no unit and no amount", row: { ...blank, ingredientId: "oats" }, invalid: ["unit", "amount"], message: "Select a unit and an amount" },
  ])("outlines only the invalid fields for $name", ({ row, invalid, message }) => {
    renderWithErrors(row);
    expect(screen.getByText(message)).toBeInTheDocument();
    const fields = {
      ingredient: screen.getAllByRole("combobox")[0]!,
      amount: screen.getByRole("spinbutton"),
      unit: screen.getByRole("combobox", { name: "Unit" }),
    };
    for (const [name, element] of Object.entries(fields)) {
      if (invalid.includes(name)) expect(element).toHaveAttribute("aria-invalid", "true");
      else expect(element).not.toHaveAttribute("aria-invalid");
    }
  });

  it("links the message to each invalid field, including the ingredient", () => {
    renderWithErrors(blank);
    const message = screen.getByText("Select an ingredient and an amount");
    expect(screen.getAllByRole("combobox")[0]).toHaveAttribute("aria-describedby", message.id);
    expect(screen.getByRole("spinbutton")).toHaveAttribute("aria-describedby", message.id);
  });

  it("shows no error for a complete row", () => {
    expect(getLogIngredientRowError({ ...blank, ingredientId: "oats", unitId: "g", amount: 5 })).toBeNull();
  });
});

describe("row display", () => {
  it("shows an unusually precise amount rounded, and the full value while typing", async () => {
    const user = userEvent.setup();
    render(
      <LogIngredientRows
        rows={[{ key: "a", ingredientId: "oats", unitId: "g", amount: 66.666666 }]}
        ingredientOptions={ingredientOptions}
        onChange={vi.fn()}
      />,
    );
    const amount = screen.getByRole("spinbutton");
    expect(amount).toHaveValue(66.67);
    await user.click(amount);
    expect(amount).toHaveValue(66.666666);
  });

  it("never displays a small positive amount as zero", () => {
    render(<LogIngredientRows rows={[{ key: "a", ingredientId: "oats", unitId: "g", amount: 0.004 }]} ingredientOptions={ingredientOptions} onChange={vi.fn()} />);
    expect(screen.getByRole("spinbutton")).toHaveValue(0.004);
  });

  it("does not use a zero placeholder that looks like a value", () => {
    render(<LogIngredientRows rows={[{ key: "a", ingredientId: null, unitId: null, amount: null }]} ingredientOptions={ingredientOptions} onChange={vi.fn()} />);
    expect(screen.getByRole("spinbutton")).not.toHaveAttribute("placeholder", "0");
  });

  it("names a long ingredient in full on hover", () => {
    render(<LogIngredientRows rows={[{ key: "a", ingredientId: "oats", unitId: "g", amount: 50 }]} ingredientOptions={ingredientOptions} onChange={vi.fn()} />);
    expect(screen.getByTitle("Organic extra-long rolled oats")).toBeInTheDocument();
  });
});
