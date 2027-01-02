import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DndContext } from "@dnd-kit/core";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { LogMealType } from "@/src/generated/enums";
import { LogMealsPanel } from "./log-meals-panel";
import type { LogDayData } from "@/lib/log/view-model";
import type { IngredientFormValues } from "@/lib/validations/ingredient";
import type { IngredientType } from "@/types/ingredient";

const save = vi.hoisted(() => vi.fn());
const refresh = vi.hoisted(() => vi.fn());
const createLogOnly = vi.hoisted(() => vi.fn());
const promote = vi.hoisted(() => vi.fn());
const createCatalog = vi.hoisted(() => vi.fn());
const getIngredient = vi.hoisted(() => vi.fn());
const updatedIngredient = vi.hoisted(() => ({ current: null as IngredientType | null }));
vi.mock("@/actions/log-actions", () => ({ saveLogMealAction: save, removeLogMealAction: vi.fn(), duplicateLogMealAction: vi.fn() }));
vi.mock("@/actions/ingredient-actions", () => ({ createLogOnlyIngredientAction: createLogOnly, createIngredientInlineAction: createCatalog, getIngredientForEditAction: getIngredient, promoteLogOnlyIngredientAction: promote, updateLogOnlyIngredientAction: vi.fn() }));
vi.mock("@/components/ingredients/form/ingredient-form", () => ({ default: ({ onSubmitValues, onSubmitted }: { onSubmitValues?: (values: IngredientFormValues) => void; onSubmitted?: (ingredient: IngredientType) => void }) => <form id="log-catalog-ingredient-form" onSubmit={(event) => { event.preventDefault(); if (onSubmitted && updatedIngredient.current) onSubmitted(updatedIngredient.current); else onSubmitValues?.({} as IngredientFormValues); }}><button type="submit">Submit catalog</button></form> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

beforeAll(() => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  HTMLElement.prototype.scrollIntoView = () => {};
  HTMLElement.prototype.scrollTo = () => {};
});

describe("LogMealsPanel", () => {
  it("keeps the mobile task panel within the changing visual viewport", async () => {
    const originalViewport = Object.getOwnPropertyDescriptor(window, "visualViewport");
    const originalWidth = window.innerWidth;
    const originalMatchMedia = window.matchMedia;
    const visualViewport = Object.assign(new EventTarget(), { height: 400, offsetTop: 20 });
    Object.defineProperty(window, "visualViewport", { configurable: true, value: visualViewport });
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 375 });
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({ matches: query === "(max-width: 767px)", addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    try {
      const user = userEvent.setup();
      const day: LogDayData = { date: new Date("2026-12-28"), dateKey: "2026-12-28", slots: [{ mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] }] };
      render(<DndContext><LogMealsPanel day={day} days={[day]} familyMemberId="person" recipeOptions={[]} ingredientOptions={[]} /></DndContext>);
      await user.click(screen.getByRole("button", { name: "Add to lunch" }));
      const dialog = screen.getByRole("dialog", { name: "Add to lunch" });
      expect(dialog).toHaveStyle({ height: "400px", bottom: `${Math.max(0, window.innerHeight - 420)}px` });
      act(() => {
        visualViewport.height = 300;
        visualViewport.dispatchEvent(new Event("resize"));
      });
      expect(dialog).toHaveStyle({ height: "300px", bottom: `${Math.max(0, window.innerHeight - 320)}px` });
    } finally {
      if (originalViewport) Object.defineProperty(window, "visualViewport", originalViewport);
      else Reflect.deleteProperty(window, "visualViewport");
      Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
      window.matchMedia = originalMatchMedia;
    }
  });

  it("opens the editor straight away, with no pick step", async () => {
    const user = userEvent.setup();
    const day: LogDayData = { date: new Date("2026-12-28"), dateKey: "2026-12-28", slots: [{ mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] }] };
    render(<DndContext><LogMealsPanel day={day} days={[day]} familyMemberId="person" recipeOptions={[]} ingredientOptions={[]} /></DndContext>);

    await user.click(screen.getByRole("button", { name: "Add to lunch" }));
    const dialog = screen.getByRole("dialog", { name: "Add to lunch", description: "Choose a recipe or add ingredients." });
    expect(within(dialog).getByText("Meal")).toBeInTheDocument();
    expect(within(dialog).getByText("Custom lunch")).toBeInTheDocument();
    expect(within(dialog).getByText("Pick a recipe to replace ingredients below.")).toBeInTheDocument();
    expect(screen.queryByText(/New custom meal/)).not.toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Add to lunch" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it.each(["create", "promote"] as const)("blocks duplicate Catalog %s submissions while the action is pending", async (mode) => {
    const user = userEvent.setup();
    const action = mode === "create" ? createCatalog : promote;
    action.mockReset();
    let finish!: (result: { type: "error"; message: string }) => void;
    action.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    const ingredientForm = { categories: [], units: [{ id: "g", name: "g", namePlural: null }], gramsUnitId: "g", iconOptions: [] };
    const ingredientOptions = [{ id: "one", logOnly: true, name: "Soup", brand: null, defaultUnitId: "g", calories: 100, fats: 0, carbs: 0, proteins: 0, unitConversions: [{ unitId: "g", unitName: "g", unitNamePlural: null, gramsPerUnit: 1 }] }];
    const meal = { id: "meal", entryRecipeId: "meal", sourceRecipeId: null, mealLabel: "Lunch" as const, cardKind: "custom" as const, title: "Soup meal", slug: null, imageUrl: null, calories: 100, fats: 0, carbs: 0, proteins: 0, ingredients: [{ ingredientId: "one", ingredientName: "Soup", source: "log-only" as const, unitId: "g", unitName: "g", amount: 100 }] };
    const day: LogDayData = { date: new Date("2026-12-28"), dateKey: "2026-12-28", slots: [{ mealType: LogMealType.LUNCH, label: "Lunch", recipes: mode === "promote" ? [meal] : [] }] };
    render(<DndContext><LogMealsPanel day={day} days={[day]} familyMemberId="person" recipeOptions={[]} ingredientOptions={ingredientOptions} ingredientForm={ingredientForm} /></DndContext>);
    if (mode === "promote") {
      screen.getByRole("button", { name: "Soup meal, 100 kcal" }).focus();
      await user.keyboard("{Enter}");
      await user.click(screen.getByRole("button", { name: "Edit ingredient" }));
    } else {
      await user.click(screen.getByRole("button", { name: "Add to lunch" }));
      await user.click(screen.getByRole("button", { name: "Add ingredient" }));
      expect(screen.getByPlaceholderText("Search ingredient…")).toHaveFocus();
      await user.type(screen.getByPlaceholderText("Search ingredient…"), "Pho");
      await user.click(screen.getByText('Create "Pho"'));
    }
    await user.click(screen.getByRole("checkbox", { name: /Save to Catalog/ }));
    const submit = screen.getByRole("button", { name: mode === "create" ? "Create ingredient" : "Update ingredient" });
    await user.click(submit);
    await waitFor(() => expect(submit).toBeDisabled());
    await user.click(submit);
    expect(action).toHaveBeenCalledTimes(1);
    await act(async () => finish({ type: "error", message: "Try again" }));
    await waitFor(() => expect(submit).toBeEnabled());
  });
  it("preserves edits and moves the saved totals and save location with a refreshed meal", async () => {
    const user = userEvent.setup();
    save.mockClear();
    save.mockResolvedValue({ type: "success" });
    const meal = { id: "meal", entryRecipeId: "meal", sourceRecipeId: null, mealLabel: "Lunch" as const, cardKind: "custom" as const, title: "Soup", slug: null, imageUrl: null, calories: 100, fats: 2, carbs: 3, proteins: 4, ingredients: [{ ingredientId: "one", ingredientName: "Soup", source: "catalog" as const, unitId: "g", unitName: "g", amount: 100 }] };
    const day: LogDayData = { date: new Date("2026-12-28"), dateKey: "2026-12-28", slots: [{ mealType: LogMealType.LUNCH, label: "Lunch", recipes: [meal] }, { mealType: LogMealType.DINNER, label: "Dinner", recipes: [] }] };
    const ingredientOptions = [{ id: "one", name: "Soup", brand: null, defaultUnitId: "g", calories: 100, fats: 2, carbs: 3, proteins: 4, unitConversions: [{ unitId: "g", unitName: "g", unitNamePlural: null, gramsPerUnit: 1 }] }];
    const panel = (data: LogDayData) => <DndContext><LogMealsPanel day={data} days={[data]} familyMemberId="person" recipeOptions={[]} ingredientOptions={ingredientOptions} /></DndContext>;
    const { rerender } = render(panel(day));

    screen.getByRole("button", { name: "Soup, 100 kcal" }).focus();
    await user.keyboard("{Enter}");
    await user.clear(screen.getByRole("spinbutton", { name: "Amount" }));
    await user.type(screen.getByRole("spinbutton", { name: "Amount" }), "200");
    const movedDay: LogDayData = { ...day, slots: [{ ...day.slots[0], recipes: [] }, { ...day.slots[1], recipes: [{ ...meal, mealLabel: "Dinner" }] }] };
    rerender(panel(movedDay));

    expect(screen.getByRole("spinbutton", { name: "Amount" })).toHaveValue(200);
    const lunch = screen.getByText("Lunch", { selector: "h3" }).parentElement?.parentElement;
    const dinner = screen.getByText("Dinner", { selector: "h3" }).parentElement?.parentElement;
    if (!lunch || !dinner) throw new Error("Meal slots not found");
    // Totals show what is logged, not the draft: the meal still counts 100 kcal until it is updated.
    expect(within(lunch).getByText("0 kcal")).toBeInTheDocument();
    expect(within(dinner).getByText("100 kcal")).toBeInTheDocument();
    expect(within(dinner).getByText("2.0g fat")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Update meal" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({ mealId: "meal", mealType: LogMealType.DINNER, ingredients: [{ ingredientId: "one", unitId: "g", amount: 200 }] })));
  });

  describe("adding a meal", () => {
    const pancakes = { id: "recipe:pancakes", name: "Pancakes", kind: "repository" as const, initialRows: [{ ingredientId: "flour", unitId: "g", amount: 100 }] };
    const flourOptions = [{ id: "flour", name: "Flour", brand: null, defaultUnitId: "g", calories: 364, fats: 1, carbs: 76, proteins: 10, unitConversions: [{ unitId: "g", unitName: "g", unitNamePlural: null, gramsPerUnit: 1 }] }];
    const lunchDay: LogDayData = { date: new Date("2026-12-28"), dateKey: "2026-12-28", slots: [{ mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] }] };
    const renderPanel = () => render(<DndContext><LogMealsPanel day={lunchDay} days={[lunchDay]} familyMemberId="person" recipeOptions={[pancakes]} ingredientOptions={flourOptions} /></DndContext>);
    const pickPancakes = async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(screen.getByRole("button", { name: "Add to lunch" }));
      await user.click(within(screen.getByRole("dialog")).getByRole("combobox", { name: "Meal" }));
      await user.click(await screen.findByRole("option", { name: /Pancakes/ }));
    };

    it("fills the rows from a picked recipe without logging anything", async () => {
      const user = userEvent.setup();
      save.mockClear();
      renderPanel();
      await pickPancakes(user);
      expect(screen.getByRole("spinbutton", { name: "Amount" })).toHaveValue(100);
      expect(save).not.toHaveBeenCalled();
    });

    it.each(["Cancel", "Close", "Escape"])("adds nothing to the log when you press %s", async (how) => {
      const user = userEvent.setup();
      save.mockClear();
      renderPanel();
      await pickPancakes(user);
      await user.click(screen.getByRole("button", { name: "Add ingredient" }));
      if (how === "Escape") {
        // The first Escape closes the ingredient search that Add ingredient opened; the second closes the panel.
        await user.keyboard("{Escape}");
        await user.keyboard("{Escape}");
      } else await user.click(screen.getByRole("button", { name: how }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      expect(save).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: "Add lunch entry" })).toBeInTheDocument();
    });

    it("logs the recipe once, and closes, when you add it", async () => {
      const user = userEvent.setup();
      save.mockClear();
      refresh.mockClear();
      save.mockResolvedValue({ type: "success", mealId: "recipe-meal" });
      renderPanel();
      await pickPancakes(user);
      await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Add to lunch" }));

      await waitFor(() => expect(save).toHaveBeenCalledWith({ familyMemberId: "person", dateKey: "2026-12-28", mealType: LogMealType.LUNCH, kind: "RECIPE", sourceRecipeId: "pancakes", planSlotId: null, customName: null, ingredients: [{ ingredientId: "flour", unitId: "g", amount: 100 }], mealId: undefined }));
      expect(save).toHaveBeenCalledTimes(1);
      expect(refresh).toHaveBeenCalled();
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });

    it("shows the new meal card and totals as soon as the panel closes, before the refreshed data arrives", async () => {
      const user = userEvent.setup();
      save.mockClear();
      save.mockResolvedValue({ type: "success", mealId: "recipe-meal" });
      renderPanel();
      await pickPancakes(user);
      await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Add to lunch" }));

      expect(await screen.findByRole("button", { name: "Pancakes, 364 kcal" })).toBeInTheDocument();
      const lunch = screen.getByText("Lunch", { selector: "h3" }).parentElement?.parentElement;
      if (!lunch) throw new Error("Lunch slot not found");
      expect(within(lunch).getAllByText("364 kcal").length).toBeGreaterThan(0);
    });

    it("shows an unnamed custom meal as Custom lunch straight away", async () => {
      const user = userEvent.setup();
      save.mockClear();
      save.mockResolvedValue({ type: "success", mealId: "custom-meal" });
      renderPanel();
      await user.click(screen.getByRole("button", { name: "Add to lunch" }));
      await user.click(screen.getByRole("button", { name: "Add ingredient" }));
      await user.click(await screen.findByRole("option", { name: /Flour/ }));
      await user.type(screen.getByRole("spinbutton", { name: "Amount" }), "50");
      await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Add to lunch" }));
      expect(await screen.findByRole("button", { name: "Custom lunch, 182 kcal" })).toBeInTheDocument();
    });

    it("adds no card when saving fails", async () => {
      const user = userEvent.setup();
      save.mockClear();
      save.mockResolvedValue({ type: "error", message: "Couldn't save meal. Try again." });
      renderPanel();
      await pickPancakes(user);
      await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Add to lunch" }));
      await waitFor(() => expect(save).toHaveBeenCalled());
      expect(screen.queryByRole("button", { name: "Pancakes, 364 kcal" })).not.toBeInTheDocument();
    });

    it("hands over to the refreshed meal without showing it twice", async () => {
      const user = userEvent.setup();
      save.mockClear();
      save.mockResolvedValue({ type: "success", mealId: "recipe-meal" });
      const panel = (data: LogDayData) => <DndContext><LogMealsPanel day={data} days={[data]} familyMemberId="person" recipeOptions={[pancakes]} ingredientOptions={flourOptions} /></DndContext>;
      const { rerender } = render(panel(lunchDay));
      await pickPancakes(user);
      await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Add to lunch" }));
      await screen.findByRole("button", { name: "Pancakes, 364 kcal" });

      const saved = { id: "recipe-meal", entryRecipeId: "recipe-meal", sourceRecipeId: "pancakes", mealLabel: "Lunch" as const, cardKind: "recipe" as const, title: "Pancakes", slug: null, imageUrl: null, calories: 364, fats: 1, carbs: 76, proteins: 10, ingredients: [] };
      rerender(panel({ ...lunchDay, slots: [{ ...lunchDay.slots[0], recipes: [saved] }] }));
      expect(screen.getAllByRole("button", { name: "Pancakes, 364 kcal" })).toHaveLength(1);
    });

    it("keeps the rows as a custom meal when you clear the recipe", async () => {
      const user = userEvent.setup();
      save.mockClear();
      save.mockResolvedValue({ type: "success", mealId: "new-meal" });
      renderPanel();
      await pickPancakes(user);
      await user.click(screen.getByRole("button", { name: "Clear meal" }));
      expect(screen.getByRole("spinbutton", { name: "Amount" })).toHaveValue(100);
      await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Add to lunch" }));
      await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({ kind: "CUSTOM", sourceRecipeId: null, customName: null, ingredients: [{ ingredientId: "flour", unitId: "g", amount: 100 }] })));
    });

    it("names a custom meal from the Meal field", async () => {
      const user = userEvent.setup();
      save.mockClear();
      save.mockResolvedValue({ type: "success", mealId: "new-meal" });
      renderPanel();
      await user.click(screen.getByRole("button", { name: "Add to lunch" }));
      await user.click(within(screen.getByRole("dialog")).getByRole("combobox", { name: "Meal" }));
      await user.type(screen.getByPlaceholderText("Search recipes or type a name…"), "Pho");
      await user.click(await screen.findByText('Name it "Pho"'));
      await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Add to lunch" }));
      await waitFor(() => expect(save).toHaveBeenCalledWith({ familyMemberId: "person", dateKey: "2026-12-28", mealType: LogMealType.LUNCH, kind: "CUSTOM", sourceRecipeId: null, planSlotId: null, customName: "Pho", ingredients: [], mealId: undefined }));
    });

    it("outlines what is missing in a row only after you press add, then follows your fixes", async () => {
      const user = userEvent.setup();
      save.mockClear();
      renderPanel();
      await user.click(screen.getByRole("button", { name: "Add to lunch" }));
      await user.click(screen.getByRole("button", { name: "Add ingredient" }));
      await user.keyboard("{Escape}");
      const dialog = screen.getByRole("dialog");
      expect(screen.queryByText("Select an ingredient and an amount")).not.toBeInTheDocument();

      await user.click(within(dialog).getByRole("button", { name: "Add to lunch" }));
      expect(await screen.findByText("Select an ingredient and an amount")).toBeInTheDocument();
      expect(save).not.toHaveBeenCalled();
      expect(screen.getByRole("spinbutton", { name: "Amount" })).toHaveAttribute("aria-invalid", "true");

      await user.click(screen.getByText("Select ingredient…"));
      await user.click(await screen.findByRole("option", { name: /Flour/ }));
      expect(await screen.findByText("Enter an amount greater than 0")).toBeInTheDocument();
      expect(screen.queryByText("Select an ingredient and an amount")).not.toBeInTheDocument();
    });
  });

  describe("editing a logged meal", () => {
    const soup = { id: "meal", entryRecipeId: "meal", sourceRecipeId: "soup", planSlotId: "plan-slot", mealLabel: "Lunch" as const, cardKind: "recipe" as const, title: "Soup", slug: "soup", imageUrl: null, calories: 100, fats: 0, carbs: 0, proteins: 0, ingredients: [{ ingredientId: "one", ingredientName: "Onion", source: "catalog" as const, unitId: "g", unitName: "g", amount: 100 }] };
    const day: LogDayData = { date: new Date("2026-12-28"), dateKey: "2026-12-28", slots: [{ mealType: LogMealType.LUNCH, label: "Lunch", recipes: [soup] }] };
    const recipes = [
      { id: "recipe:soup", name: "Soup", kind: "repository" as const, initialRows: [{ ingredientId: "one", unitId: "g", amount: 100 }] },
      { id: "recipe:stew", name: "Stew", kind: "repository" as const, initialRows: [{ ingredientId: "one", unitId: "g", amount: 300 }] },
    ];
    const ingredientOptions = [{ id: "one", name: "Onion", brand: null, defaultUnitId: "g", calories: 40, fats: 0, carbs: 9, proteins: 1, unitConversions: [{ unitId: "g", unitName: "g", unitNamePlural: null, gramsPerUnit: 1 }] }];
    const open = async (user: ReturnType<typeof userEvent.setup>) => {
      render(<DndContext><LogMealsPanel day={day} days={[day]} familyMemberId="person" recipeOptions={recipes} ingredientOptions={ingredientOptions} /></DndContext>);
      screen.getByRole("button", { name: "Soup, 100 kcal" }).focus();
      await user.keyboard("{Enter}");
    };

    it("is titled Edit lunch, shows its recipe, and waits for a change before Update meal", async () => {
      const user = userEvent.setup();
      await open(user);
      const dialog = screen.getByRole("dialog", { name: "Edit lunch", description: "Choose a recipe or add ingredients." });
      expect(within(dialog).getByRole("combobox", { name: "Meal" })).toHaveTextContent("Soup");
      expect(within(dialog).getByRole("button", { name: "Update meal" })).toBeDisabled();
    });

    it("switches to another recipe in place and drops the plan link", async () => {
      const user = userEvent.setup();
      save.mockClear();
      save.mockResolvedValue({ type: "success", mealId: "meal" });
      await open(user);
      await user.click(within(screen.getByRole("dialog")).getByRole("combobox", { name: "Meal" }));
      await user.click(await screen.findByRole("option", { name: /Stew/ }));
      await user.click(screen.getByRole("button", { name: "Update meal" }));
      await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({ mealId: "meal", kind: "RECIPE", sourceRecipeId: "stew", planSlotId: null, customName: null, ingredients: [{ ingredientId: "one", unitId: "g", amount: 300 }] })));
    });

    it("shows the updated meal right away, in the same place", async () => {
      const user = userEvent.setup();
      save.mockClear();
      save.mockResolvedValue({ type: "success", mealId: "meal" });
      await open(user);
      await user.click(within(screen.getByRole("dialog")).getByRole("combobox", { name: "Meal" }));
      await user.click(await screen.findByRole("option", { name: /Stew/ }));
      await user.click(screen.getByRole("button", { name: "Update meal" }));
      expect(await screen.findByRole("button", { name: "Stew, 120 kcal" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Soup, 100 kcal" })).not.toBeInTheDocument();
    });

    it("turns into a custom meal with the same rows when you clear the recipe", async () => {
      const user = userEvent.setup();
      save.mockClear();
      save.mockResolvedValue({ type: "success", mealId: "meal" });
      await open(user);
      await user.click(screen.getByRole("button", { name: "Clear meal" }));
      await user.click(screen.getByRole("button", { name: "Update meal" }));
      await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({ mealId: "meal", kind: "CUSTOM", sourceRecipeId: null, planSlotId: null, customName: null, ingredients: [{ ingredientId: "one", unitId: "g", amount: 100 }] })));
    });

    it("keeps the plan link when you switch away and back to the same recipe", async () => {
      const user = userEvent.setup();
      save.mockClear();
      save.mockResolvedValue({ type: "success", mealId: "meal" });
      await open(user);
      await user.click(within(screen.getByRole("dialog")).getByRole("combobox", { name: "Meal" }));
      await user.click(await screen.findByRole("option", { name: /Stew/ }));
      await user.click(within(screen.getByRole("dialog")).getByRole("combobox", { name: "Meal" }));
      await user.click(await screen.findByRole("option", { name: /Soup/ }));
      await user.type(screen.getByRole("spinbutton", { name: "Amount" }), "5");
      await user.click(screen.getByRole("button", { name: "Update meal" }));
      await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({ sourceRecipeId: "soup", planSlotId: "plan-slot" })));
    });

    it("leaves the saved meal untouched when you cancel", async () => {
      const user = userEvent.setup();
      save.mockClear();
      await open(user);
      await user.click(screen.getByRole("button", { name: "Clear meal" }));
      await user.click(screen.getByRole("button", { name: "Cancel" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      expect(save).not.toHaveBeenCalled();
    });
  });

  it("stages a log-only ingredient until the meal is saved", async () => {
    const user = userEvent.setup();
    createLogOnly.mockClear();
    createLogOnly.mockResolvedValue({ type: "success", ingredient: { id: "persisted", defaultUnitId: "g" } });
    save.mockResolvedValue({ type: "success", mealId: "new-meal" });
    const day: LogDayData = { date: new Date("2026-12-28"), dateKey: "2026-12-28", slots: [{ mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] }] };
    const ingredientForm = { categories: [], units: [{ id: "g", name: "g", namePlural: null }, { id: "ml", name: "ml", namePlural: null }], gramsUnitId: "g", iconOptions: [] };
    render(<DndContext><LogMealsPanel day={day} days={[day]} familyMemberId="person" recipeOptions={[]} ingredientOptions={[]} ingredientForm={ingredientForm} /></DndContext>);

    await user.click(screen.getByRole("button", { name: "Add to lunch" }));
    await user.click(screen.getByRole("button", { name: "Add ingredient" }));
    expect(screen.getByPlaceholderText("Search ingredient…")).toHaveFocus();
    await user.type(screen.getByPlaceholderText("Search ingredient…"), "Pho");
    await user.click(screen.getByText('Create "Pho"'));
    expect(screen.getByRole("checkbox", { name: /Save to Catalog/ })).not.toBeChecked();
    // The name is already typed, so the dialog opens on calories.
    await waitFor(() => expect(screen.getByRole("spinbutton", { name: "Calories" })).toHaveFocus());
    await user.type(screen.getByRole("spinbutton", { name: "Calories" }), "100");
    await user.type(screen.getByRole("spinbutton", { name: "Fat" }), "2");
    await user.type(screen.getByRole("spinbutton", { name: "Carbs" }), "3");
    await user.type(screen.getByRole("spinbutton", { name: "Protein" }), "4");
    await user.click(screen.getByRole("button", { name: "Create ingredient" }));
    expect(createLogOnly).not.toHaveBeenCalled();
    // The Create dialog finishes closing a moment after the click; until then the amount field is hidden.
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 300)); });
    await user.type(await screen.findByRole("spinbutton", { name: "Amount" }), "100");
    const slot = screen.getByText("Lunch", { selector: "h3" }).parentElement?.parentElement;
    if (!slot) throw new Error("Lunch slot not found");
    // The slot's totals stay at what is logged while you build the meal; the panel's own badges show the draft.
    expect(within(slot).getByText("0 kcal")).toBeInTheDocument();
    expect(within(slot).getByText("0.0g fat")).toBeInTheDocument();
    expect(within(screen.getByRole("dialog")).getByText("100 kcal")).toBeInTheDocument();
    expect(within(screen.getByRole("dialog")).getByText("2.0g fat")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add to lunch" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({
      ingredients: [{ ingredientId: expect.stringMatching(/^draft-/), unitId: "g", amount: 100 }],
      draftIngredients: [{ id: expect.stringMatching(/^draft-/), values: { name: "Pho", calories: 100, fats: 2, carbs: 3, proteins: 4 } }],
    })));
    expect(createLogOnly).not.toHaveBeenCalled();
    // Once added, the slot counts the meal without waiting for the refreshed day.
    await waitFor(() => expect(within(slot).getByText("100 kcal")).toBeInTheDocument());
  });

  it.each([[1, 125], [2, 250]])("converts unsupported units to grams before saving an open meal after promotion (factor %s)", async (factor, expectedAmount) => {
    const user = userEvent.setup();
    save.mockClear();
    save.mockResolvedValue({ type: "success" });
    promote.mockResolvedValue({ type: "success", ingredient: { id: "one", name: "Soup", brand: null, descriptor: null, category: null, defaultUnitId: "bowl", calories: 100, fats: 0, carbs: 0, proteins: 0, unitConversions: [{ unitId: "g", gramsPerUnit: 1, unit: { name: "g", namePlural: null } }, { unitId: "bowl", gramsPerUnit: 250, unit: { name: "bowl", namePlural: "bowls" } }] } });
    const ingredientOptions = [{ id: "one", logOnly: true, name: "Soup", brand: null, defaultUnitId: "g", calories: 100, fats: 0, carbs: 0, proteins: 0, unitConversions: [{ unitId: "g", unitName: "g", unitNamePlural: null, gramsPerUnit: 1 }, { unitId: "ml", unitName: "ml", unitNamePlural: null, gramsPerUnit: factor }] }];
    const ingredientForm = { categories: [], units: [{ id: "g", name: "g", namePlural: null }, { id: "ml", name: "ml", namePlural: null }], gramsUnitId: "g", iconOptions: [] };
    const day: LogDayData = { date: new Date("2026-12-28"), dateKey: "2026-12-28", slots: [{ mealType: LogMealType.LUNCH, label: "Lunch", recipes: [{ id: "meal", entryRecipeId: "meal", sourceRecipeId: null, mealLabel: "Lunch", cardKind: "custom", title: "Soup meal", slug: null, imageUrl: null, calories: 100, fats: 0, carbs: 0, proteins: 0, ingredients: [{ ingredientId: "one", ingredientName: "Soup", source: "log-only", unitId: "ml", unitName: "ml", amount: 100 }, { ingredientId: "one", ingredientName: "Soup", source: "log-only", unitId: "g", unitName: "g", amount: 50 }] }] }] };
    render(<DndContext><LogMealsPanel day={day} days={[day]} familyMemberId="person" recipeOptions={[]} ingredientOptions={ingredientOptions} ingredientForm={ingredientForm} /></DndContext>);

    screen.getByRole("button", { name: "Soup meal, 100 kcal" }).focus();
    await user.keyboard("{Enter}");
    await user.clear(screen.getAllByRole("spinbutton", { name: "Amount" })[0]);
    await user.type(screen.getAllByRole("spinbutton", { name: "Amount" })[0], "125");
    await user.click(screen.getAllByRole("button", { name: "Edit ingredient" })[0]);
    await user.click(screen.getByRole("checkbox", { name: /Save to Catalog/ }));
    await user.click(screen.getByRole("button", { name: "Submit catalog" }));
    await waitFor(() => expect(promote).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole("button", { name: "Update meal" })).toBeEnabled());
    await user.click(screen.getByRole("button", { name: "Update meal" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({ ingredients: [{ ingredientId: "one", unitId: "g", amount: expectedAmount }, { ingredientId: "one", unitId: "g", amount: 50 }] })));
  });

  it("converts removed Catalog units in the open meal without losing unsaved edits", async () => {
    const user = userEvent.setup();
    save.mockClear();
    save.mockResolvedValue({ type: "success" });
    const ingredient = { id: "one", name: "Soup", brand: null, descriptor: null, category: null, categoryId: null, defaultUnitId: "g", calories: 100, fats: 0, carbs: 0, proteins: 0, unitConversions: [{ unitId: "g", gramsPerUnit: 1, unit: { name: "g", namePlural: null } }] };
    updatedIngredient.current = ingredient as IngredientType;
    getIngredient.mockResolvedValue({ type: "success", ingredient });
    const ingredientOptions = [{ id: "one", name: "Soup", brand: null, defaultUnitId: "g", calories: 100, fats: 0, carbs: 0, proteins: 0, unitConversions: [{ unitId: "g", unitName: "g", unitNamePlural: null, gramsPerUnit: 1 }, { unitId: "bowl", unitName: "bowl", unitNamePlural: "bowls", gramsPerUnit: 250 }] }];
    const ingredientForm = { categories: [], units: [{ id: "g", name: "g", namePlural: null }, { id: "bowl", name: "bowl", namePlural: "bowls" }], gramsUnitId: "g", iconOptions: [] };
    const day: LogDayData = { date: new Date("2026-12-28"), dateKey: "2026-12-28", slots: [{ mealType: LogMealType.LUNCH, label: "Lunch", recipes: [{ id: "meal", entryRecipeId: "meal", sourceRecipeId: null, mealLabel: "Lunch", cardKind: "custom", title: "Soup meal", slug: null, imageUrl: null, calories: 100, fats: 0, carbs: 0, proteins: 0, ingredients: [{ ingredientId: "one", ingredientName: "Soup", source: "catalog", unitId: "bowl", unitName: "bowl", amount: 1 }, { ingredientId: "one", ingredientName: "Soup", source: "catalog", unitId: "g", unitName: "g", amount: 50 }] }] }] };
    render(<DndContext><LogMealsPanel day={day} days={[day]} familyMemberId="person" recipeOptions={[]} ingredientOptions={ingredientOptions} ingredientForm={ingredientForm} /></DndContext>);

    screen.getByRole("button", { name: "Soup meal, 100 kcal" }).focus();
    await user.keyboard("{Enter}");
    await user.clear(screen.getAllByRole("spinbutton", { name: "Amount" })[0]);
    await user.type(screen.getAllByRole("spinbutton", { name: "Amount" })[0], "2");
    await user.click(screen.getAllByRole("button", { name: "Edit ingredient" })[0]);
    await user.click(await screen.findByRole("button", { name: "Submit catalog" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Update meal" })).toBeEnabled());
    await user.click(screen.getByRole("button", { name: "Update meal" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({ ingredients: [{ ingredientId: "one", unitId: "g", amount: 500 }, { ingredientId: "one", unitId: "g", amount: 50 }] })));
    updatedIngredient.current = null;
  });
});
