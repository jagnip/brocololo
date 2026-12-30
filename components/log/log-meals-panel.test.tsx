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

  it("opens and closes the add task panel", async () => {
    const user = userEvent.setup();
    const day: LogDayData = { date: new Date("2026-12-28"), dateKey: "2026-12-28", slots: [{ mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] }] };
    render(<DndContext><LogMealsPanel day={day} days={[day]} familyMemberId="person" recipeOptions={[]} ingredientOptions={[]} /></DndContext>);

    await user.click(screen.getByRole("button", { name: "Add to lunch" }));
    expect(screen.getByRole("dialog", { name: "Add to lunch" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search recipes or name a meal")).toBeInTheDocument();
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
      await user.click(screen.getByText("New custom meal (Custom lunch)"));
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
  it("preserves edits and moves live totals and save location with a refreshed meal", async () => {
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
    expect(within(lunch).getByText("0 kcal")).toBeInTheDocument();
    expect(within(dinner).getByText("200 kcal")).toBeInTheDocument();
    expect(within(dinner).getByText("4.0g fat")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({ mealId: "meal", mealType: LogMealType.DINNER, ingredients: [{ ingredientId: "one", unitId: "g", amount: 200 }] })));
  });

  it("adds a selected recipe in one tap and opens its editor", async () => {
    const user = userEvent.setup();
    save.mockClear();
    refresh.mockClear();
    save.mockResolvedValue({ type: "success", mealId: "recipe-meal" });
    const day: LogDayData = { date: new Date("2026-12-28"), dateKey: "2026-12-28", slots: [{ mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] }] };
    const ingredients = [{ ingredientId: "flour", unitId: "g", amount: 100 }];
    render(<DndContext><LogMealsPanel day={day} days={[day]} familyMemberId="person" recipeOptions={[{ id: "recipe:pancakes", name: "Pancakes", kind: "repository", initialRows: ingredients }]} ingredientOptions={[]} /></DndContext>);

    await user.click(screen.getByRole("button", { name: "Add to lunch" }));
    await user.click(screen.getByText("Pancakes"));

    await waitFor(() => expect(save).toHaveBeenCalledWith({ familyMemberId: "person", dateKey: "2026-12-28", mealType: LogMealType.LUNCH, kind: "RECIPE", sourceRecipeId: "pancakes", planSlotId: null, customName: null, ingredients }));
    expect(refresh).toHaveBeenCalled();
    expect(save).toHaveBeenCalledTimes(1);
    // The editor opens on the logged recipe; Save waits for the refreshed day (plan link unknown).
    expect(await screen.findByRole("button", { name: "Save" })).toBeDisabled();
    expect(screen.getByText("Lunch", { selector: "h3" }).closest("[data-slot='card']")).not.toHaveAttribute("data-active");
  });

  it("focuses a proxy synchronously when opening Add on mobile", () => {
    const width = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 375 });
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({ matches: query === "(max-width: 767px)", addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const day: LogDayData = { date: new Date("2026-12-28"), dateKey: "2026-12-28", slots: [{ mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] }] };
    render(<DndContext><LogMealsPanel day={day} days={[day]} familyMemberId="person" recipeOptions={[]} ingredientOptions={[]} /></DndContext>);
    const focus = vi.spyOn(HTMLInputElement.prototype, "focus");
    act(() => {
      screen.getByRole("button", { name: "Add to lunch" }).click();
      expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    });
    focus.mockRestore();
    Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
    window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  });
  it("saves a named custom meal without replacing a slot", async () => {
    const user = userEvent.setup();
    save.mockResolvedValue({ type: "success", mealId: "new-meal" });
    const day: LogDayData = { date: new Date("2026-12-28"), dateKey: "2026-12-28", slots: [{ mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] }] };
    render(<DndContext><LogMealsPanel day={day} days={[day]} familyMemberId="person" recipeOptions={[]} ingredientOptions={[]} /></DndContext>);

    await user.click(screen.getByRole("button", { name: "Add to lunch" }));
    await user.type(screen.getByPlaceholderText("Search recipes or name a meal"), "Pho");
    await user.click(screen.getByText('New custom meal "Pho"'));
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(save).toHaveBeenCalledWith({ familyMemberId: "person", dateKey: "2026-12-28", mealType: LogMealType.LUNCH, kind: "CUSTOM", sourceRecipeId: null, planSlotId: null, customName: "Pho", ingredients: [], mealId: undefined }));
    expect(refresh).toHaveBeenCalled();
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
    await user.click(screen.getByText("New custom meal (Custom lunch)"));
    await user.click(screen.getByRole("button", { name: "Add ingredient" }));
    expect(screen.getByPlaceholderText("Search ingredient…")).toHaveFocus();
    await user.type(screen.getByPlaceholderText("Search ingredient…"), "Pho");
    await user.click(screen.getByText('Create "Pho"'));
    expect(screen.getByRole("checkbox", { name: /Save to Catalog/ })).not.toBeChecked();
    // The name is already typed, so the dialog opens on calories.
    await waitFor(() => expect(screen.getByRole("spinbutton", { name: "Calories" })).toHaveFocus());
    await user.type(screen.getByRole("spinbutton", { name: "Calories" }), "100");
    await user.type(screen.getByRole("spinbutton", { name: "Fats" }), "2");
    await user.type(screen.getByRole("spinbutton", { name: "Carbs" }), "3");
    await user.type(screen.getByRole("spinbutton", { name: "Proteins" }), "4");
    await user.click(screen.getByRole("button", { name: "Create ingredient" }));
    expect(createLogOnly).not.toHaveBeenCalled();
    await user.type(screen.getByRole("spinbutton"), "100");
    const slot = screen.getByText("Lunch", { selector: "h3" }).parentElement?.parentElement;
    if (!slot) throw new Error("Lunch slot not found");
    expect(within(slot).getByText("100 kcal")).toBeInTheDocument();
    expect(within(slot).getByText("2.0g fat")).toBeInTheDocument();
    expect(within(slot).getByText("3.0g carbs")).toBeInTheDocument();
    expect(within(slot).getByText("4.0g protein")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({
      ingredients: [{ ingredientId: expect.stringMatching(/^draft-/), unitId: "g", amount: 100 }],
      draftIngredients: [{ id: expect.stringMatching(/^draft-/), values: { name: "Pho", calories: 100, fats: 2, carbs: 3, proteins: 4 } }],
    })));
    expect(createLogOnly).not.toHaveBeenCalled();
    await waitFor(() => expect(within(slot).getByText("0 kcal")).toBeInTheDocument());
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
    await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
    await user.click(screen.getByRole("button", { name: "Save" }));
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
    await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({ ingredients: [{ ingredientId: "one", unitId: "g", amount: 500 }, { ingredientId: "one", unitId: "g", amount: 50 }] })));
    updatedIngredient.current = null;
  });
});
