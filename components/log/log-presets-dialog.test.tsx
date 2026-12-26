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

    expect(screen.getByRole("heading", { name: "Manage presets" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "New preset" }));

    expect(screen.getByRole("heading", { name: "New preset" })).toBeInTheDocument();
    expect(screen.getByLabelText("Preset name")).toBeInTheDocument();
    expect(screen.getByText("Ingredients per count")).toBeInTheDocument();
  });

  it("validates a draft before calling the create action", async () => {
    const user = userEvent.setup();
    renderDialog({ presets: [] });

    await user.click(screen.getByRole("button", { name: "New preset" }));
    await user.click(screen.getByRole("button", { name: "Save preset" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Enter a preset name.");
    expect(actions.createLogPresetAction).not.toHaveBeenCalled();
  });

  it("creates a preset with the validated ingredient payload", async () => {
    const user = userEvent.setup();
    const onPresetCreated = vi.fn();
    actions.createLogPresetAction.mockResolvedValue({ type: "success", data: preset });
    renderDialog({ presets: [], onPresetCreated });

    await user.click(screen.getByRole("button", { name: "New preset" }));
    await user.type(screen.getByLabelText("Preset name"), "Morning coffee");
    await user.click(screen.getByText("Select ingredient..."));
    await user.type(screen.getByPlaceholderText("Search ingredient..."), "Coffee");
    await user.click(screen.getByText("Coffee"));
    await user.type(screen.getByRole("spinbutton"), "5");
    await user.click(screen.getByRole("button", { name: "Save preset" }));

    await waitFor(() => expect(actions.createLogPresetAction).toHaveBeenCalledWith({
      name: "Morning coffee",
      ingredients: [{ ingredientId: "coffee", unitId: "g", amount: 5 }],
    }));
    expect(onPresetCreated).toHaveBeenCalledWith(preset);
    expect(screen.getByRole("heading", { name: "Manage presets" })).toBeInTheDocument();
  });

  it("returns an edit draft to the list when cancelled", async () => {
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByRole("button", { name: "Edit Morning coffee" }));
    expect(screen.getByRole("heading", { name: "Edit preset" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.getByRole("heading", { name: "Manage presets" })).toBeInTheDocument();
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
    await user.clear(screen.getByLabelText("Preset name"));
    await user.type(screen.getByLabelText("Preset name"), "Renamed");
    await user.click(screen.getByRole("button", { name: "Save preset" }));

    await waitFor(() => expect(actions.updateLogPresetAction).toHaveBeenCalled());
    expect(onPresetCreated).not.toHaveBeenCalled();
  });
});
