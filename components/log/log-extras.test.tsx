import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LogExtras } from "./log-extras";

const presets = [
  { id: "coffee", name: "Coffee", revision: 1, ingredients: [] },
  { id: "water", name: "Water", revision: 1, ingredients: [] },
  { id: "tea", name: "Evening tea", revision: 1, ingredients: [] },
];

function setup(overrides: Partial<React.ComponentProps<typeof LogExtras>> = {}) {
  const props: React.ComponentProps<typeof LogExtras> = {
    presets,
    chips: [
      { presetId: "coffee", name: "Coffee", count: 2, deleted: false },
      { presetId: "water", name: "Water", count: 0, deleted: false },
    ],
    selection: new Set(["coffee", "water"]),
    summaries: { coffee: "18 g coffee beans · 150 ml oat milk" },
    onStep: vi.fn(),
    onSelectionChange: vi.fn(),
    onManage: vi.fn(),
    ...overrides,
  };
  render(<LogExtras {...props} />);
  return props;
}

describe("LogExtras", () => {
  it("shows a chip for every selected preset, including those at zero, with the count between minus and plus", () => {
    setup();
    expect(screen.getByLabelText("Coffee count")).toHaveTextContent("2");
    expect(screen.getByLabelText("Water count")).toHaveTextContent("0");
    expect(screen.queryByText("Evening tea")).not.toBeInTheDocument();
  });

  it("reports a single plus or minus tap and disables minus at zero", async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole("button", { name: "Add one Coffee" }));
    expect(props.onStep).toHaveBeenCalledWith("coffee", 1);
    await user.click(screen.getByRole("button", { name: "Remove one Coffee" }));
    expect(props.onStep).toHaveBeenCalledWith("coffee", -1);
    expect(screen.getByRole("button", { name: "Remove one Water" })).toBeDisabled();
  });

  it("previews chips in the manager's order without changing counts or saving selection", () => {
    const props = setup({ presets: [presets[1], presets[0], presets[2]] });
    const chips = within(screen.getByTestId("log-extras-chips")).getAllByRole("group");

    expect(chips.map((chip) => chip.getAttribute("aria-label"))).toEqual(["Water", "Coffee"]);
    expect(screen.getByLabelText("Coffee count")).toHaveTextContent("2");
    expect(props.onSelectionChange).not.toHaveBeenCalled();
    expect(props.onStep).not.toHaveBeenCalled();
  });

  it("names the full preset and its ingredients on hover", () => {
    setup();
    expect(screen.getByTitle("Coffee — 18 g coffee beans · 150 ml oat milk")).toBeInTheDocument();
  });

  it("lets minus but not plus act on a preset that was deleted after this day", async () => {
    const user = userEvent.setup();
    const props = setup({
      chips: [{ presetId: "old", name: "Old drink", count: 1, deleted: true }],
      selection: new Set(["old"]),
    });
    expect(screen.getByRole("button", { name: "Add one Old drink" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Remove one Old drink" }));
    expect(props.onStep).toHaveBeenCalledWith("old", -1);
  });

  it("changes only the selection from the sliders menu, never a count", async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole("button", { name: "Choose usuals" }));
    const menu = screen.getByRole("menu");
    expect(within(menu).getByRole("menuitemcheckbox", { name: "Coffee" })).toHaveAttribute("aria-checked", "true");
    expect(within(menu).getByRole("menuitemcheckbox", { name: "Evening tea" })).toHaveAttribute("aria-checked", "false");

    await user.click(within(menu).getByRole("menuitemcheckbox", { name: "Evening tea" }));
    expect(props.onSelectionChange).toHaveBeenLastCalledWith(["coffee", "water", "tea"]);

    await user.click(within(menu).getByRole("menuitemcheckbox", { name: "Coffee" }));
    expect(props.onSelectionChange).toHaveBeenLastCalledWith(["water"]);
    expect(props.onStep).not.toHaveBeenCalled();
  });

  it("opens the manage dialog from the menu", async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole("button", { name: "Choose usuals" }));
    await user.click(screen.getByRole("menuitem", { name: "Manage usuals" }));
    expect(props.onManage).toHaveBeenCalledTimes(1);
  });

  it("explains presets and offers to create one when none exist", async () => {
    const user = userEvent.setup();
    const props = setup({ presets: [], chips: [], selection: new Set() });
    expect(screen.getByRole("status")).toHaveTextContent("No usuals yet");
    await user.click(screen.getByRole("button", { name: "Manage usuals" }));
    expect(props.onManage).toHaveBeenCalledTimes(1);
  });
});
