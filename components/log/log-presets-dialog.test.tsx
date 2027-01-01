import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LogPresetDefinition } from "@/lib/log/presets";
import type { LogIngredientOption } from "./log-ingredient-rows";

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = ResizeObserverMock;
}
if (!HTMLElement.prototype.scrollIntoView) {
  HTMLElement.prototype.scrollIntoView = () => {};
}
if (!HTMLElement.prototype.scrollTo) {
  HTMLElement.prototype.scrollTo = () => {};
}

const actions = vi.hoisted(() => ({
  createLogPresetAction: vi.fn(),
  updateLogPresetAction: vi.fn(),
  deleteLogPresetAction: vi.fn(),
}));

vi.mock("@/actions/log-preset-actions", () => actions);

import { LogPresetsDialog } from "./log-presets-dialog";

const ingredientOptions: LogIngredientOption[] = [{
  id: "coffee",
  name: "Coffee",
  brand: null,
  defaultUnitId: "g",
  calories: 0,
  proteins: 0,
  fats: 0,
  carbs: 0,
  unitConversions: [{ unitId: "g", gramsPerUnit: 1, unitName: "g", unitNamePlural: null }],
}];

const preset: LogPresetDefinition = {
  id: "preset-1",
  name: "Morning coffee",
  revision: 1,
  ingredients: [{ ingredientId: "coffee", unitId: "g", amount: 5 }],
};

function renderDialog(overrides: Partial<ComponentProps<typeof LogPresetsDialog>> = {}) {
  return render(
    <LogPresetsDialog
      open
      onOpenChange={vi.fn()}
      presets={[preset]}
      ingredientOptions={ingredientOptions}
      {...overrides}
    />,
  );
}

describe("LogPresetsDialog", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the manager heading and editor labels", async () => {
    const user = userEvent.setup();
    renderDialog();

    expect(screen.getByRole("heading", { name: "Manage usuals" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "New usual" }));

    expect(screen.getByRole("heading", { name: "New usual" })).toBeInTheDocument();
    expect(screen.getByLabelText("Usual name")).toBeInTheDocument();
    expect(screen.getByText("Ingredients per count")).toBeInTheDocument();
  });

  it("shows the empty usuals state outside the list", () => {
    renderDialog({ presets: [] });
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("No usuals yet");
    expect(status.closest("ul")).toBeNull();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("previews keyboard reordering without saving a preset", async () => {
    const user = userEvent.setup();
    const secondPreset = { ...preset, id: "preset-2", name: "Afternoon coffee" };
    const onPresetsChange = vi.fn();
    renderDialog({ presets: [preset, secondPreset], onPresetsChange });
    const rectSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const index = this.tagName === "LI" ? [...this.parentElement!.children].indexOf(this) : 0;
      return new DOMRect(0, index * 64, 400, 56);
    });

    try {
      screen.getByRole("button", { name: "Reorder Morning coffee" }).focus();
      await user.keyboard("[Space][ArrowDown]");
      await user.keyboard("[Space]");

      await waitFor(() => expect(onPresetsChange).toHaveBeenCalledWith([secondPreset, preset]));
      expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("Afternoon coffee");
      expect(actions.updateLogPresetAction).not.toHaveBeenCalled();
      expect(actions.createLogPresetAction).not.toHaveBeenCalled();
      expect(actions.deleteLogPresetAction).not.toHaveBeenCalled();
    } finally {
      rectSpy.mockRestore();
    }
  });

  it("validates a draft before calling the create action", async () => {
    const user = userEvent.setup();
    renderDialog({ presets: [] });

    await user.click(screen.getByRole("button", { name: "New usual" }));
    await user.click(screen.getByRole("button", { name: "Save usual" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Enter a usual name.");
    expect(actions.createLogPresetAction).not.toHaveBeenCalled();
  });

  it("creates a preset with the validated ingredient payload", async () => {
    const user = userEvent.setup();
    const onPresetCreated = vi.fn();
    actions.createLogPresetAction.mockResolvedValue({ type: "success", data: preset });
    renderDialog({ presets: [], onPresetCreated });

    await user.click(screen.getByRole("button", { name: "New usual" }));
    await user.type(screen.getByLabelText("Usual name"), "Morning coffee");
    await user.click(screen.getByText("Select ingredient…"));
    await user.type(screen.getByPlaceholderText("Search ingredient…"), "Coffee");
    await user.click(screen.getByText("Coffee"));
    await user.type(screen.getByRole("spinbutton"), "5");
    await user.click(screen.getByRole("button", { name: "Save usual" }));

    await waitFor(() => expect(actions.createLogPresetAction).toHaveBeenCalledWith({
      name: "Morning coffee",
      ingredients: [{ ingredientId: "coffee", unitId: "g", amount: 5 }],
    }));
    expect(onPresetCreated).toHaveBeenCalledWith(preset);
    expect(screen.getByRole("heading", { name: "Manage usuals" })).toBeInTheDocument();
  });

  it("returns an edit draft to the list when cancelled", async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByRole("button", { name: "Edit Morning coffee" }));
    expect(screen.getByRole("heading", { name: "Edit usual" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.getByRole("heading", { name: "Manage usuals" })).toBeInTheDocument();
    expect(screen.getByText("Morning coffee")).toBeInTheDocument();
  });

  it("confirms deletion before calling the delete action", async () => {
    const user = userEvent.setup();
    const onPresetDeleted = vi.fn();
    actions.deleteLogPresetAction.mockResolvedValue({ type: "success", data: preset.id });
    renderDialog({ onPresetDeleted });

    await user.click(screen.getByRole("button", { name: "Delete Morning coffee" }));
    expect(screen.getByRole("heading", { name: 'Delete "Morning coffee"?' })).toBeInTheDocument();
    expect(actions.deleteLogPresetAction).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(actions.deleteLogPresetAction).toHaveBeenCalledWith({
      presetId: "preset-1",
      expectedRevision: 1,
    }));
    expect(onPresetDeleted).toHaveBeenCalledWith("preset-1");
  });

  it("separates a preset's ingredients with middots", () => {
    renderDialog({
      presets: [{ ...preset, ingredients: [{ ingredientId: "coffee", unitId: "g", amount: 5 }, { ingredientId: "coffee", unitId: "g", amount: 2 }] }],
    });
    expect(screen.getByText("5 g Coffee · 2 g Coffee")).toBeInTheDocument();
  });

  it("tells the user today's count goes but past days stay when deleting", async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.click(screen.getByRole("button", { name: "Delete Morning coffee" }));
    expect(screen.getByText("Today's count will be removed; past days stay unchanged.")).toBeInTheDocument();
  });

  it("only announces a created preset, not an edited one", async () => {
    const user = userEvent.setup();
    const onPresetCreated = vi.fn();
    actions.updateLogPresetAction.mockResolvedValue({ type: "success", data: { ...preset, name: "Renamed", revision: 2 } });
    renderDialog({ onPresetCreated });

    await user.click(screen.getByRole("button", { name: "Edit Morning coffee" }));
    await user.clear(screen.getByLabelText("Usual name"));
    await user.type(screen.getByLabelText("Usual name"), "Renamed");
    await user.click(screen.getByRole("button", { name: "Save usual" }));

    await waitFor(() => expect(actions.updateLogPresetAction).toHaveBeenCalled());
    expect(onPresetCreated).not.toHaveBeenCalled();
  });
});
