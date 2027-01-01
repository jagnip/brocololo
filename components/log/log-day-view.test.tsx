import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useCallback, useState, type ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LogMealType } from "@/src/generated/enums";
import { LogDayView, type LogToolbarControls } from "./log-day-view";
import type { LogDayData } from "@/lib/log/view-model";

const filterState = vi.hoisted(() => ({ pending: false }));
const setTopbarConfigMock = vi.hoisted(() => vi.fn());
const dndState = vi.hoisted(() => ({ onDragEnd: null as null | ((event: unknown) => void) }));

// jsdom cannot drag: capture the handler so tests can drop a card programmatically.
vi.mock("@dnd-kit/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@dnd-kit/core")>();
  return {
    ...actual,
    DndContext: ({ children, onDragEnd }: { children: React.ReactNode; onDragEnd?: (event: unknown) => void }) => {
      dndState.onDragEnd = onDragEnd ?? null;
      return <>{children}</>;
    },
  };
});

vi.mock("@/components/context/topbar-context", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/context/topbar-context")>();
  return {
    ...actual,
    useTopbar: () => ({
      config: null,
      setConfig: setTopbarConfigMock,
      clearConfig: vi.fn(),
      isLogFilterPending: filterState.pending,
      setLogFilterPending: vi.fn(),
    }),
  };
});

function renderLogDayView(ui: React.ReactElement) {
  return render(ui);
}

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
  usePathname: () => "/log/log-1",
  useSearchParams: () => stableSearchParams,
}));

// Stable reference — a fresh URLSearchParams each render breaks Radix Select in LogPersonSelect.
const stableSearchParams = new URLSearchParams("");

const appendNextLogDayActionMock = vi.fn();
const removeLogDayActionMock = vi.fn();
const upsertLogSlotActionMock = vi.fn();
const upsertLogSlotForDateActionMock = vi.fn();
const clearLogSlotForDateActionMock = vi.fn();
const placePlannerPoolItemActionMock = vi.fn();
const saveLogMealActionMock = vi.fn();
const removeLogMealActionMock = vi.fn();
const duplicateLogMealActionMock = vi.fn();
const moveLogMealActionMock = vi.fn();
const moveLogSlotActionMock = vi.fn();
const toastErrorMock = vi.hoisted(() => vi.fn());

vi.mock("sonner", () => ({
  toast: { error: toastErrorMock, success: vi.fn(), info: vi.fn() },
}));

vi.mock("@/actions/log-actions", () => ({
  appendNextLogDayAction: (...args: unknown[]) =>
    appendNextLogDayActionMock(...args),
  removeLogDayAction: (...args: unknown[]) => removeLogDayActionMock(...args),
  clearLogEntryAssignmentAction: vi.fn(),
  placePlannerPoolItemAction: (...args: unknown[]) => placePlannerPoolItemActionMock(...args),
  saveLogMealAction: (...args: unknown[]) => saveLogMealActionMock(...args),
  removeLogMealAction: (...args: unknown[]) => removeLogMealActionMock(...args),
  duplicateLogMealAction: (...args: unknown[]) => duplicateLogMealActionMock(...args),
  moveLogMealAction: (...args: unknown[]) => moveLogMealActionMock(...args),
  moveLogSlotAction: (...args: unknown[]) => moveLogSlotActionMock(...args),
  upsertLogSlotAction: (...args: unknown[]) => upsertLogSlotActionMock(...args),
  upsertLogSlotForDateAction: (...args: unknown[]) => upsertLogSlotForDateActionMock(...args),
  clearLogSlotForDateAction: (...args: unknown[]) => clearLogSlotForDateActionMock(...args),
}));

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (!globalThis.ResizeObserver) {
  // Cmdk-based selects rely on ResizeObserver in jsdom tests.
  globalThis.ResizeObserver =
    ResizeObserverMock as unknown as typeof ResizeObserver;
}

if (!HTMLElement.prototype.scrollIntoView) {
  // Cmdk attempts to scroll highlighted options into view.
  HTMLElement.prototype.scrollIntoView = () => {};
}

if (!HTMLElement.prototype.scrollTo) {
  HTMLElement.prototype.scrollTo = () => {};
}

// Radix Select uses pointer capture APIs which aren't implemented in jsdom.
if (!("hasPointerCapture" in Element.prototype)) {
  (Element.prototype as any).hasPointerCapture = () => false;
}
if (!("setPointerCapture" in Element.prototype)) {
  (Element.prototype as any).setPointerCapture = () => {};
}
if (!("releasePointerCapture" in Element.prototype)) {
  (Element.prototype as any).releasePointerCapture = () => {};
}

const testFamilyMembers = [
  {
    id: "family-self",
    name: "You",
    isSelf: true,
    sortOrder: 0,
    portionMultiplier: 1,
  },
] as const;
const toolbarFamilyMembers = testFamilyMembers.map((member) => ({ ...member }));

const ingredientFormDependencies = {
  categories: [{ id: "cat-dairy", name: "Dairy" }],
  units: [{ id: "unit-g", name: "g", namePlural: null }],
  gramsUnitId: "unit-g",
  iconOptions: [],
};

function TestLogDayView(props: ComponentProps<typeof LogDayView>) {
  return (
    <LogDayView
      familyMembers={[...testFamilyMembers]}
      {...props}
    />
  );
}

function TestLogDayViewWithToolbar(props: ComponentProps<typeof LogDayView>) {
  const [toolbar, setToolbar] = useState<LogToolbarControls | null>(null);
  const registerToolbar = useCallback((node: LogToolbarControls | null) => {
    setToolbar(node);
  }, []);

  return (
    <>
      {toolbar?.viewSwitcher}
      {toolbar?.filters}
      <TestLogDayView
        {...props}
        familyMembers={toolbarFamilyMembers}
        hideDayPersonInHeader
        onRegisterToolbarControls={registerToolbar}
      />
    </>
  );
}

/** Both navigation layouts render in jsdom (CSS hides one), so tests scope to one. */
const layoutOf = (name: "toolbar" | "context") => within(document.querySelector(`[data-layout="${name}"]`) as HTMLElement);
const toolbarLayout = () => layoutOf("toolbar");
const contextLayout = () => layoutOf("context");

/** Navigation labels and Today depend on the clock: pin it (UTC, like the Log's date keys). */
function freezeToday(iso = "2026-03-17T12:00:00.000Z") {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(iso));
}

describe("LogDayView", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    filterState.pending = false;
    appendNextLogDayActionMock.mockResolvedValue({
      type: "success",
      dateKey: "2026-03-18",
    });
    removeLogDayActionMock.mockResolvedValue({
      type: "success",
      nextDayKey: "2026-03-19",
    });
  });

  it.each([
    ["2026-03-17", true],
    ["2026-03-20", false],
  ])("shows the plan pool only on days inside that plan (%s)", (dayKey, inPlan) => {
    const days: LogDayData[] = ["2026-03-17", "2026-03-20"].map((key) => ({
      date: new Date(`${key}T00:00:00.000Z`),
      dateKey: key,
      slots: [],
    }));
    renderLogDayView(
      <TestLogDayView
        days={days}
        calendarNavigation
        hideDayPersonInHeader
        allowDayManagement={false}
        initialSelectedDayKey={dayKey}
        planRanges={[{ id: "plan-1", startKey: "2026-03-16", endKey: "2026-03-19" }]}
        plannerPool={[
          {
            id: "plan-slot-1",
            planSlotId: "slot-1",
            planId: "plan-1",
            date: new Date("2026-03-18T00:00:00.000Z"),
            dateKey: "2026-03-18",
            mealType: LogMealType.BREAKFAST,
            mealLabel: "Breakfast",
            title: "Planned oatmeal",
            sourceRecipeId: "recipe-oatmeal",
            imageUrl: null,
            ingredients: [],
          },
        ]}
      />,
    );

    if (inPlan) {
      expect(screen.getByText("Planned oatmeal")).toBeInTheDocument();
    } else {
      expect(screen.queryByText("Planned oatmeal")).not.toBeInTheDocument();
      expect(screen.getByText("No plan covers this day.")).toBeInTheDocument();
    }
  });

  it("keeps planned meals foldable in the separate Log layout on phones", async () => {
    vi.stubGlobal("innerWidth", 390);
    const user = userEvent.setup();
    const date = new Date("2026-03-17T00:00:00.000Z");

    try {
      renderLogDayView(
        <TestLogDayViewWithToolbar
          days={[{ date, dateKey: "2026-03-17", slots: [] }]}
          logId="log-1"
          familyMemberId="family-self"
          allowDayManagement={false}
          plannerPool={[
            {
              id: "plan-slot-1",
              planSlotId: "slot-1",
              date,
              dateKey: "2026-03-17",
              mealType: LogMealType.BREAKFAST,
              mealLabel: "Breakfast",
              title: "Planned oatmeal",
              sourceRecipeId: "recipe-oatmeal",
              imageUrl: null,
              ingredients: [],
            },
          ]}
        />,
      );

      const trigger = await screen.findByRole("button", { name: "Planned meals" });
      expect(trigger).toHaveAttribute("aria-expanded", "false");
      expect(trigger).toHaveAttribute("data-variant", "outline");
      expect(screen.queryByText("Planned oatmeal")).not.toBeInTheDocument();

      await user.click(trigger);
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByText("Planned oatmeal")).toBeVisible();

      await user.click(screen.getByRole("tab", { name: "Summary" }));
      expect(screen.queryByRole("button", { name: "Planned meals" })).not.toBeInTheDocument();
      await user.click(screen.getByRole("tab", { name: "Day" }));
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByText("Planned oatmeal")).toBeVisible();

      await user.click(trigger);
      expect(trigger).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByText("Planned oatmeal")).not.toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("switches from one-day tracking to the weekly summary", async () => {
    const user = userEvent.setup();
    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          {
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [
              {
                id: "r1",
                entryRecipeId: "r1",
                sourceRecipeId: "recipe-oatmeal",
                mealLabel: "Breakfast",
                cardKind: "recipe",
                title: "Oatmeal",
                slug: "oatmeal",
                imageUrl: null,
                calories: 350,
                proteins: 12,
                fats: 7,
                carbs: 60,
              },
            ],
          },
          { mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] },
          { mealType: LogMealType.SNACK, label: "Snack", recipes: [] },
          { mealType: LogMealType.DINNER, label: "Dinner", recipes: [] },
        ],
      },
    ];

    const view = renderLogDayView(<TestLogDayViewWithToolbar days={days} />);

    const printMock = vi.spyOn(window, "print").mockImplementation(() => {});
    await user.click(await screen.findByRole("tab", { name: "Summary" }));

    expect(screen.getByRole("heading", { name: "Daily breakdown" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Planned meals" })).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Print / Save PDF" }));
    expect(printMock).toHaveBeenCalledOnce();
    printMock.mockRestore();

    await user.click(screen.getByRole("checkbox", { name: "Select all days" }));
    expect(screen.getByRole("button", { name: "Print / Save PDF" })).toBeDisabled();
    await user.click(screen.getByRole("tab", { name: "Day" }));
    await user.click(screen.getByRole("tab", { name: "Summary" }));
    expect(screen.getByRole("checkbox", { name: "Select all days" })).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Print / Save PDF" })).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: "Select all days" }));
    expect(screen.getByRole("button", { name: "Print / Save PDF" })).toBeEnabled();

    filterState.pending = true;
    view.rerender(<TestLogDayViewWithToolbar days={days} />);
    expect(screen.getByRole("button", { name: "Print / Save PDF" })).toBeDisabled();
    filterState.pending = false;
    view.rerender(<TestLogDayViewWithToolbar days={[]} />);
    expect(screen.getByRole("button", { name: "Print / Save PDF" })).toBeDisabled();
  });

  it("groups duplicate planner pool cards and shows quantity counter", () => {
    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          {
            entryId: "entry-breakfast",
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [],
          },
          {
            entryId: "entry-lunch",
            mealType: LogMealType.LUNCH,
            label: "Lunch",
            recipes: [],
          },
          {
            entryId: "entry-snack",
            mealType: LogMealType.SNACK,
            label: "Snack",
            recipes: [],
          },
          {
            entryId: "entry-dinner",
            mealType: LogMealType.DINNER,
            label: "Dinner",
            recipes: [],
          },
        ],
      },
    ];

    renderLogDayView(
      <TestLogDayView
        days={days}
        plannerPool={[
          {
            id: "pool-1",
            planSlotId: "slot-1",
            date: new Date("2026-03-17T00:00:00.000Z"),
            dateKey: "2026-03-17",
            mealType: LogMealType.DINNER,
            mealLabel: "Dinner",
            title: "Salmon Rice",
            sourceRecipeId: "recipe-salmon-rice",
            imageUrl: null,
            ingredients: [],
          },
          {
            id: "pool-2",
            planSlotId: "slot-2",
            date: new Date("2026-03-18T00:00:00.000Z"),
            dateKey: "2026-03-18",
            mealType: LogMealType.BREAKFAST,
            mealLabel: "Breakfast",
            title: "Salmon Rice",
            sourceRecipeId: "recipe-salmon-rice",
            imageUrl: null,
            ingredients: [],
          },
        ]}
      />,
    );

    expect(screen.getByText("Planned meals")).toBeInTheDocument();
    expect(screen.getByText("Salmon Rice")).toBeInTheDocument();
    expect(screen.getByText("x2")).toBeInTheDocument();
  });

  it("renders all four slots and shows snack recipe when present", () => {
    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          {
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [
              {
                id: "r1",
                entryRecipeId: "r1",
                sourceRecipeId: "recipe-oatmeal",
                mealLabel: "Breakfast",
                cardKind: "recipe",
                title: "Oatmeal",
                slug: "oatmeal",
                imageUrl: null,
                calories: 350,
                proteins: 12,
                fats: 7,
                carbs: 60,
              },
            ],
          },
          {
            mealType: LogMealType.LUNCH,
            label: "Lunch",
            recipes: [
              {
                id: "r2",
                entryRecipeId: "r2",
                sourceRecipeId: "recipe-chicken-bowl",
                mealLabel: "Lunch",
                cardKind: "recipe",
                title: "Chicken Bowl",
                slug: "chicken-bowl",
                imageUrl: null,
                calories: 500,
                proteins: 40,
                fats: 18,
                carbs: 30,
              },
            ],
          },
          {
            mealType: LogMealType.SNACK,
            label: "Snack",
            recipes: [
              {
                id: "r-snack",
                entryRecipeId: "r-snack",
                sourceRecipeId: "recipe-yogurt",
                mealLabel: "Snack",
                cardKind: "recipe",
                title: "Yogurt with frozen fruits and nuts",
                slug: "yogurt-with-frozen-fruits-and-nuts",
                imageUrl: null,
                calories: 280,
                proteins: 18,
                fats: 10,
                carbs: 26,
              },
            ],
          },
          {
            mealType: LogMealType.DINNER,
            label: "Dinner",
            recipes: [
              {
                id: "r3",
                entryRecipeId: "r3",
                sourceRecipeId: "recipe-salmon-rice",
                mealLabel: "Dinner",
                cardKind: "recipe",
                title: "Salmon Rice",
                slug: "salmon-rice",
                imageUrl: null,
                calories: 620,
                proteins: 45,
                fats: 22,
                carbs: 48,
              },
            ],
          },
        ],
      },
    ];

    renderLogDayView(<TestLogDayView days={days} />);

    // Compact slot cards show recipe title + macros, not a separate meal-label line.
    expect(screen.getByText("Oatmeal")).toBeInTheDocument();
    expect(screen.getByText("Chicken Bowl")).toBeInTheDocument();
    expect(screen.getByText("Salmon Rice")).toBeInTheDocument();
    const nutrition = within(screen.getByRole("region", { name: "Daily nutrition" }));
    expect(nutrition.getByText("Calories")).toBeInTheDocument();
    expect(nutrition.getByText("1750 kcal")).toBeInTheDocument();
    expect(nutrition.getByText("Protein")).toBeInTheDocument();
    expect(nutrition.getByText("115.0 g")).toBeInTheDocument();
    expect(nutrition.getByText("Fat")).toBeInTheDocument();
    expect(nutrition.getByText("57.0 g")).toBeInTheDocument();
    expect(nutrition.getByText("Carbs")).toBeInTheDocument();
    expect(nutrition.getByText("164.0 g")).toBeInTheDocument();
    expect(screen.queryByText("Snack: empty")).not.toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: /^yogurt with frozen fruits and nuts, 280 kcal$/i,
      }),
    ).toBeInTheDocument();
  });

  it("opens another week using the Log calendar while preserving the person and view", async () => {
    freezeToday();
    const user = userEvent.setup();
    renderLogDayView(
      <TestLogDayView
        days={[{ date: new Date("2026-03-17T00:00:00Z"), dateKey: "2026-03-17", slots: [] }]}
        calendarNavigation
        hideDayPersonInHeader
        allowDayManagement={false}
      />,
    );
    await user.click(toolbarLayout().getByRole("button", { name: /^Log day: Tuesday 17 March 2026/ }));
    await user.click(screen.getByRole("button", { name: /\b25 march 2026/i }));
    expect(pushMock).toHaveBeenCalledWith("/log?day=2026-03-25&view=day&memberId=family-self");
    expect(screen.queryByRole("button", { name: /\b25 march 2026/i })).not.toBeInTheDocument();
  });

  it("follows the URL day when it changes within the week", () => {
    freezeToday();
    const days: LogDayData[] = ["2026-03-16", "2026-03-17", "2026-03-18"].map((key) => ({
      date: new Date(`${key}T00:00:00.000Z`),
      dateKey: key,
      slots: [],
    }));
    const view = renderLogDayView(
      <TestLogDayView days={days} calendarNavigation hideDayPersonInHeader allowDayManagement={false} initialSelectedDayKey="2026-03-16" />,
    );
    expect(toolbarLayout().getByRole("button", { name: /^Log day: Monday 16 March 2026/ })).toBeInTheDocument();
    view.rerender(
      <TestLogDayView days={days} calendarNavigation hideDayPersonInHeader allowDayManagement={false} initialSelectedDayKey="2026-03-18" />,
    );
    expect(toolbarLayout().getByRole("button", { name: /^Log day: Wednesday 18 March 2026/ })).toBeInTheDocument();
  });

  it("puts the Day/Summary switcher in the header sub-bar", () => {
    const day = { date: new Date("2026-03-17T00:00:00Z"), dateKey: "2026-03-17", slots: [] };
    renderLogDayView(
      <TestLogDayView days={[day]} calendarNavigation hideDayPersonInHeader allowDayManagement={false} />,
    );

    const config = setTopbarConfigMock.mock.calls.at(-1)?.[0];
    expect(config.breadcrumbs).toEqual([{ label: "Log" }]);
    expect(config.subNav).toBeTruthy();
    expect(config.leftContent).toBeUndefined();
    // The lower toolbar no longer repeats the switcher.
    expect(screen.queryByRole("tab", { name: "Summary" })).not.toBeInTheDocument();
  });

  it("removes only the selected logged meal and closes its editor", async () => {
    const user = userEvent.setup();
    removeLogMealActionMock.mockResolvedValue({ type: "success" });
    const day: LogDayData = {
      date: new Date("2026-03-17T00:00:00Z"),
      dateKey: "2026-03-17",
      slots: [
        {
          mealType: LogMealType.BREAKFAST,
          label: "Breakfast",
          entryId: "entry-1",
          recipes: [
            {
              id: "r1",
              entryRecipeId: "r1",
              sourceRecipeId: "recipe-oatmeal",
              planSlotId: "slot-1",
              mealLabel: "Breakfast",
              cardKind: "recipe",
              title: "Oatmeal",
              slug: "oatmeal",
              imageUrl: null,
              calories: 350,
              proteins: 12,
              fats: 7,
              carbs: 60,
              ingredients: [
                { ingredientId: "ingredient-1", ingredientName: "Oats", unitId: "unit-g", unitName: "g", amount: 60 },
              ],
            },
          ],
        },
        { mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] },
        { mealType: LogMealType.SNACK, label: "Snack", recipes: [] },
        { mealType: LogMealType.DINNER, label: "Dinner", recipes: [] },
      ],
    };
    renderLogDayView(
      <TestLogDayViewWithToolbar
        days={[day]}
        calendarNavigation
        allowDayManagement={false}
        initialSelectedDayKey="2026-03-17"
        familyMemberId="family-self"
        ingredientOptions={[
          {
            id: "ingredient-1",
            name: "Oats",
            brand: null,
            defaultUnitId: "unit-g",
            calories: 380,
            proteins: 13,
            fats: 7,
            carbs: 68,
            unitConversions: [{ unitId: "unit-g", gramsPerUnit: 1, unitName: "g", unitNamePlural: null }],
          },
        ]}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Oatmeal, 350 kcal" }));
    const dialog = screen.getByRole("dialog", { name: "Oatmeal" });
    expect(within(dialog).getByRole("spinbutton")).toHaveValue(60);
    await user.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove Oatmeal" }));

    await waitFor(() =>
      expect(removeLogMealActionMock).toHaveBeenCalledWith({
        familyMemberId: "family-self",
        mealId: "r1",
      }),
    );
    expect(refreshMock).toHaveBeenCalled();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
  });

  it("returns a removed planned meal to the pool immediately and blocks input until the server answers", async () => {
    const user = userEvent.setup();
    let finish: (value: { type: "success" }) => void = () => {};
    removeLogMealActionMock.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const day: LogDayData = {
      date: new Date("2026-03-17T00:00:00Z"),
      dateKey: "2026-03-17",
      slots: [
        {
          mealType: LogMealType.BREAKFAST,
          label: "Breakfast",
          entryId: "entry-1",
          recipes: [
            {
              id: "r1",
              entryRecipeId: "r1",
              sourceRecipeId: "recipe-oatmeal",
              planSlotId: "slot-1",
              mealLabel: "Breakfast",
              cardKind: "recipe",
              title: "Oatmeal",
              slug: "oatmeal",
              imageUrl: null,
              calories: 350,
              proteins: 12,
              fats: 7,
              carbs: 60,
              ingredients: [],
            },
          ],
        },
        { mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] },
        { mealType: LogMealType.SNACK, label: "Snack", recipes: [] },
        { mealType: LogMealType.DINNER, label: "Dinner", recipes: [] },
      ],
    };
    renderLogDayView(
      <TestLogDayViewWithToolbar
        days={[day]}
        calendarNavigation
        allowDayManagement={false}
        initialSelectedDayKey="2026-03-17"
        familyMemberId="family-self"
        planRanges={[{ id: "plan-1", startKey: "2026-03-16", endKey: "2026-03-19" }]}
        plannerPool={[]}
      />,
    );
    expect(screen.getByText("All planned meals are logged.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove Oatmeal" }));
    expect(removeLogMealActionMock).toHaveBeenCalledWith({ familyMemberId: "family-self", mealId: "r1" });

    try {
      // Server has not answered yet: the meal is already back in Planned meals, and the Log is busy.
      expect(screen.queryByText("All planned meals are logged.")).not.toBeInTheDocument();
      expect(screen.getByText("Oatmeal")).toBeInTheDocument();
      const busy = document.querySelector("section[aria-busy='true']");
      expect(busy).not.toBeNull();
      expect(busy).toHaveAttribute("inert");
    } finally {
      await act(async () => finish({ type: "success" }));
    }
    await waitFor(() => expect(document.querySelector("section[aria-busy='true']")).toBeNull());
  });

  it("restores a failed meal removal without removing its slot siblings", async () => {
    const user = userEvent.setup();
    let finish: (value: { type: "error"; message: string }) => void = () => {};
    removeLogMealActionMock.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    const meal = { sourceRecipeId: "recipe-oatmeal", planSlotId: "slot-1", mealLabel: "Breakfast" as const, cardKind: "recipe" as const, slug: null, imageUrl: null, calories: 350, proteins: 12, fats: 7, carbs: 60, ingredients: [] };
    const day: LogDayData = { date: new Date("2026-03-17T00:00:00Z"), dateKey: "2026-03-17", slots: [{ mealType: LogMealType.BREAKFAST, label: "Breakfast", entryId: "entry-1", recipes: [{ ...meal, id: "r1", entryRecipeId: "r1", title: "Oatmeal" }, { ...meal, id: "r2", entryRecipeId: "r2", planSlotId: null, title: "Toast" }] }] };
    renderLogDayView(<TestLogDayViewWithToolbar days={[day]} calendarNavigation allowDayManagement={false} initialSelectedDayKey="2026-03-17" familyMemberId="family-self" planRanges={[{ id: "plan-1", startKey: "2026-03-16", endKey: "2026-03-19" }]} plannerPool={[]} />);

    await user.click(screen.getByRole("button", { name: "Remove Oatmeal" }));
    expect(screen.getByRole("button", { name: "Toast, 350 kcal", hidden: true })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Oatmeal, 350 kcal", hidden: true })).not.toBeInTheDocument();
    await act(async () => finish({ type: "error", message: "Removal failed" }));
    expect(screen.getByRole("button", { name: "Oatmeal, 350 kcal" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Toast, 350 kcal" })).toBeInTheDocument();
    expect(screen.getByText("All planned meals are logged.")).toBeInTheDocument();
    expect(toastErrorMock).toHaveBeenCalledWith("Removal failed");
  });

  it("keeps the Log busy until a dropped planned meal is saved", async () => {
    let finish: (value: { type: "success" }) => void = () => {};
    saveLogMealActionMock.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const day: LogDayData = {
      date: new Date("2026-03-17T00:00:00Z"),
      dateKey: "2026-03-17",
      slots: [
        { mealType: LogMealType.BREAKFAST, label: "Breakfast", entryId: "entry-1", recipes: [] },
        { mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] },
        { mealType: LogMealType.SNACK, label: "Snack", recipes: [] },
        { mealType: LogMealType.DINNER, label: "Dinner", recipes: [] },
      ],
    };
    const item = {
      id: "plan-slot-1",
      planSlotId: "slot-1",
      planId: "plan-1",
      date: new Date("2026-03-17T00:00:00Z"),
      dateKey: "2026-03-17",
      mealType: LogMealType.BREAKFAST,
      mealLabel: "Breakfast" as const,
      title: "Planned oatmeal",
      sourceRecipeId: "recipe-oatmeal",
      imageUrl: null,
      ingredients: [],
    };
    renderLogDayView(
      <TestLogDayViewWithToolbar
        days={[day]}
        logId="log-1"
        familyMemberId="family-self"
        allowDayManagement={false}
        initialSelectedDayKey="2026-03-17"
        plannerPool={[item]}
      />,
    );

    act(() => {
      dndState.onDragEnd?.({
        active: { data: { current: { type: "planner-pool-item", item } } },
        over: { data: { current: { type: "log-slot", dateKey: "2026-03-17", mealType: LogMealType.BREAKFAST, entryId: "entry-1" } } },
      });
    });

    await waitFor(() => expect(document.querySelector("section[aria-busy='true']")).not.toBeNull());
    expect(document.querySelector("section[aria-busy='true']")).toHaveAttribute("inert");

    await act(async () => {
      finish({ type: "success" });
    });
    await waitFor(() => expect(document.querySelector("section[aria-busy='true']")).toBeNull());
  });

  it("places a dropped planned meal optimistically and restores the pool when saving fails", async () => {
    let finish: (value: { type: "error"; message: string }) => void = () => {};
    saveLogMealActionMock.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    const date = new Date("2026-03-17T00:00:00Z");
    const day: LogDayData = {
      date, dateKey: "2026-03-17",
      slots: [{
        mealType: LogMealType.BREAKFAST, label: "Breakfast", entryId: "entry-1",
        recipes: [{
          id: "old", entryId: "entry-1", entryRecipeId: "old", planSlotId: "old-slot",
          plannedPoolDate: date, plannedPoolMealType: LogMealType.BREAKFAST,
          sourceRecipeId: "old-recipe", mealLabel: "Breakfast", cardKind: "recipe",
          title: "Old oatmeal", slug: null, imageUrl: null,
          calories: 0, proteins: 0, fats: 0, carbs: 0, ingredients: [],
        }],
      }],
    };
    const item = {
      id: "plan-new-slot", planSlotId: "new-slot", planId: "plan-1", date,
      dateKey: day.dateKey, mealType: LogMealType.BREAKFAST, mealLabel: "Breakfast" as const,
      title: "New pancakes", sourceRecipeId: "new-recipe", imageUrl: null, ingredients: [],
    };
    renderLogDayView(<TestLogDayViewWithToolbar days={[day]} logId="log-1" familyMemberId="family-self" allowDayManagement={false} initialSelectedDayKey={day.dateKey} planRanges={[{ id: "plan-1", startKey: "2026-03-16", endKey: "2026-03-19" }]} plannerPool={[item]} />);

    act(() => dndState.onDragEnd?.({
      active: { data: { current: { type: "planner-pool-item", item } } },
      over: { data: { current: { type: "log-slot", dateKey: day.dateKey, mealType: LogMealType.BREAKFAST, entryId: "entry-1" } } },
    }));

    const pool = screen.getByText("Planned meals").closest("section") as HTMLElement;
    expect(screen.getByText("Old oatmeal")).toBeInTheDocument();
    // Optimistic: the meal is in its slot and out of the pool while the save is pending.
    expect(within(pool).queryByText("New pancakes")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New pancakes, 0 kcal" })).toBeInTheDocument();
    expect(saveLogMealActionMock).toHaveBeenCalledWith(expect.objectContaining({
      familyMemberId: "family-self", dateKey: day.dateKey, mealType: LogMealType.BREAKFAST,
      kind: "RECIPE", sourceRecipeId: "new-recipe", planSlotId: "new-slot",
    }));
    expect(document.querySelector("section[aria-busy='true']")).toHaveAttribute("inert");
    await act(async () => finish({ type: "error", message: "Couldn't place meal" }));
    expect(within(pool).getByText("New pancakes")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "New pancakes, 0 kcal" })).not.toBeInTheDocument();
    expect(screen.getByText("Old oatmeal")).toBeInTheDocument();
    expect(toastErrorMock).toHaveBeenCalledWith("Couldn't place meal");
  });

  it("moves one logged meal and reports a failed move", async () => {
    let finish: (value: { type: "error"; message: string }) => void = () => {};
    moveLogMealActionMock.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    const recipe = (id: string, title: string) => ({
      id, entryRecipeId: id, sourceRecipeId: id, planSlotId: null,
      mealLabel: "Breakfast" as const, cardKind: "recipe" as const, title,
      slug: null, imageUrl: null, calories: 0, proteins: 0, fats: 0, carbs: 0, ingredients: [],
    });
    const day: LogDayData = {
      date: new Date("2026-03-17T00:00:00Z"), dateKey: "2026-03-17",
      slots: [
        { mealType: LogMealType.BREAKFAST, label: "Breakfast", entryId: "entry-1", recipes: [recipe("r1", "Oatmeal")] },
        { mealType: LogMealType.LUNCH, label: "Lunch", entryId: "entry-2", recipes: [recipe("r2", "Salad")] },
      ],
    };
    renderLogDayView(<TestLogDayViewWithToolbar days={[day]} logId="log-1" familyMemberId="family-self" allowDayManagement={false} initialSelectedDayKey="2026-03-17" />);
    act(() => dndState.onDragEnd?.({
      active: { data: { current: { type: "log-meal", mealId: "r1" } } },
      over: { data: { current: { type: "log-slot", entryId: "entry-2", dateKey: day.dateKey, mealType: LogMealType.LUNCH } } },
    }));
    expect(document.querySelector("section[aria-busy='true']")).toHaveAttribute("inert");
    expect(moveLogMealActionMock).toHaveBeenCalledWith({ mealId: "r1", targetMealType: LogMealType.LUNCH, familyMemberId: "family-self" });
    await act(async () => finish({ type: "error", message: "Move failed" }));
    expect(screen.getByText("Oatmeal")).toBeInTheDocument();
    expect(screen.getByText("Salad")).toBeInTheDocument();
    expect(toastErrorMock).toHaveBeenCalledWith("Move failed");
    expect(document.querySelector("section[aria-busy='true']")).toBeNull();
  });

  it("preserves a planned custom meal name when duplicating in the date-based log", async () => {
    const user = userEvent.setup();
    duplicateLogMealActionMock.mockResolvedValue({ type: "success" });
    const day: LogDayData = {
      date: new Date("2026-03-17T00:00:00Z"), dateKey: "2026-03-17",
      slots: [{
        mealType: LogMealType.BREAKFAST, label: "Breakfast", entryId: "entry-1",
        recipes: [{
          id: "custom-1", entryId: "entry-1", entryRecipeId: "custom-1", sourceRecipeId: null,
          planIdeaCustomName: "Family pancakes", mealLabel: "Breakfast", cardKind: "custom",
          title: "Family pancakes", slug: null, imageUrl: null,
          calories: 0, proteins: 0, fats: 0, carbs: 0, ingredients: [],
        }],
      }],
    };
    renderLogDayView(<TestLogDayView days={[day]} familyMemberId="family-self" allowDayManagement={false} initialSelectedDayKey={day.dateKey} />);

    await user.click(screen.getByRole("button", { name: "Duplicate Family pancakes" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: "Lunch" }));
    await user.click(within(dialog).getByRole("button", { name: "Duplicate entry" }));
    await waitFor(() => expect(duplicateLogMealActionMock).toHaveBeenCalledWith({
      familyMemberId: "family-self", mealId: "custom-1", targetDateKey: day.dateKey, targetMealType: LogMealType.LUNCH,
    }));
  });

  it("loads the last seven days and a range picker when switching to Summary", async () => {
    freezeToday();
    const user = userEvent.setup();
    const day = { date: new Date("2026-03-17T00:00:00Z"), dateKey: "2026-03-17", slots: [] };
    const view = renderLogDayView(
      <TestLogDayViewWithToolbar
        days={[day]}
        calendarNavigation
        allowDayManagement={false}
        initialSelectedDayKey="2026-03-17"
        familyMemberId="family-self"
      />,
    );
    expect(toolbarLayout().queryByRole("button", { name: /^Summary range:/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Summary" }));
    // No from/to → the server defaults the range to the last seven days.
    expect(pushMock).toHaveBeenCalledWith("/log?view=summary&day=2026-03-17&memberId=family-self");

    view.rerender(
      <TestLogDayViewWithToolbar
        days={[day]}
        calendarNavigation
        allowDayManagement={false}
        initialSelectedDayKey="2026-03-17"
        initialViewMode="summary"
        summaryRange={{ start: "2026-03-11", end: "2026-03-17" }}
        familyMemberId="family-self"
      />,
    );
    expect(toolbarLayout().getByRole("button", { name: "Summary range: 11 – 17 Mar. Choose dates" })).toBeInTheDocument();
    expect(toolbarLayout().queryByRole("button", { name: /^Log day:/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Day" }));
    expect(pushMock).toHaveBeenLastCalledWith("/log?view=day&day=2026-03-17&memberId=family-self");
  });

  it("switches dates and views using the standalone Log toolbar", async () => {
    const user = userEvent.setup();
    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          {
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [
              {
                id: "r1",
                entryRecipeId: "r1",
                sourceRecipeId: "recipe-oatmeal",
                mealLabel: "Breakfast",
                cardKind: "recipe",
                title: "Oatmeal",
                slug: "oatmeal",
                imageUrl: null,
                calories: 350,
                proteins: 12,
                fats: 7,
                carbs: 60,
              },
            ],
          },
          { mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] },
          { mealType: LogMealType.SNACK, label: "Snack", recipes: [] },
          { mealType: LogMealType.DINNER, label: "Dinner", recipes: [] },
        ],
      },
      {
        date: new Date("2026-03-18T00:00:00.000Z"),
        dateKey: "2026-03-18",
        slots: [
          {
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [
              {
                id: "r2",
                entryRecipeId: "r2",
                sourceRecipeId: "recipe-eggs",
                mealLabel: "Breakfast",
                cardKind: "recipe",
                title: "Scrambled Eggs",
                slug: "scrambled-eggs",
                imageUrl: null,
                calories: 280,
                proteins: 20,
                fats: 18,
                carbs: 4,
              },
            ],
          },
          { mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] },
          { mealType: LogMealType.SNACK, label: "Snack", recipes: [] },
          { mealType: LogMealType.DINNER, label: "Dinner", recipes: [] },
        ],
      },
    ];

    renderLogDayView(
      <TestLogDayView days={days} hideDayPersonInHeader allowDayManagement={false} />,
    );

    expect(screen.getByText("Oatmeal")).toBeInTheDocument();
    expect(screen.queryByText("Scrambled Eggs")).not.toBeInTheDocument();

    await user.click(screen.getByRole("combobox", { name: "Log day" }));
    const nextDayOption = await screen.findByText(/wednesday 18 mar/i);
    await user.click(nextDayOption);

    expect(screen.getByText("Scrambled Eggs")).toBeInTheDocument();
    expect(screen.queryByText("Oatmeal")).not.toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Summary" }));
    expect(screen.getByRole("heading", { name: "Daily breakdown" })).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Day" }));
    expect(screen.getByRole("combobox", { name: "Log day" })).toHaveTextContent(/wednesday 18 mar/i);
  });

  it("uses initialSelectedDayKey when provided", () => {
    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          {
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [
              {
                id: "r1",
                entryRecipeId: "r1",
                sourceRecipeId: "recipe-oatmeal",
                mealLabel: "Breakfast",
                cardKind: "recipe",
                title: "Oatmeal",
                slug: "oatmeal",
                imageUrl: null,
                calories: 350,
                proteins: 12,
                fats: 7,
                carbs: 60,
              },
            ],
          },
          { mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] },
          { mealType: LogMealType.SNACK, label: "Snack", recipes: [] },
          { mealType: LogMealType.DINNER, label: "Dinner", recipes: [] },
        ],
      },
      {
        date: new Date("2026-03-18T00:00:00.000Z"),
        dateKey: "2026-03-18",
        slots: [
          {
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [
              {
                id: "r2",
                entryRecipeId: "r2",
                sourceRecipeId: "recipe-eggs",
                mealLabel: "Breakfast",
                cardKind: "recipe",
                title: "Scrambled Eggs",
                slug: "scrambled-eggs",
                imageUrl: null,
                calories: 280,
                proteins: 20,
                fats: 18,
                carbs: 4,
              },
            ],
          },
          { mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] },
          { mealType: LogMealType.SNACK, label: "Snack", recipes: [] },
          { mealType: LogMealType.DINNER, label: "Dinner", recipes: [] },
        ],
      },
    ];

    renderLogDayView(<TestLogDayView days={days} initialSelectedDayKey="2026-03-18" />);

    expect(screen.getByText("Scrambled Eggs")).toBeInTheDocument();
    expect(screen.queryByText("Oatmeal")).not.toBeInTheDocument();
  });

  it("opens the ingredient editor in a modal when a recipe card is clicked", async () => {
    const user = userEvent.setup();

    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          {
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [
              {
                id: "entry-recipe-1",
                entryId: "entry-1",
                entryRecipeId: "entry-recipe-1",
                sourceRecipeId: "recipe-oatmeal",
                mealLabel: "Breakfast",
                cardKind: "recipe",
                title: "Oatmeal",
                slug: "oatmeal",
                imageUrl: null,
                calories: 350,
                proteins: 12,
                fats: 7,
                carbs: 60,
                ingredients: [
                  {
                    ingredientId: "ingredient-1",
                    ingredientName: "Oats",
                    unitId: "unit-g",
                    unitName: "g",
                    amount: 60,
                  },
                ],
              },
            ],
          },
          {
            mealType: LogMealType.LUNCH,
            label: "Lunch",
            recipes: [],
          },
          {
            mealType: LogMealType.SNACK,
            label: "Snack",
            recipes: [],
          },
          {
            mealType: LogMealType.DINNER,
            label: "Dinner",
            recipes: [],
          },
        ],
      },
    ];

    const view = renderLogDayView(
      <TestLogDayViewWithToolbar
        days={days}
        logId="log-1"
        person="PRIMARY"
        ingredientOptions={[
          {
            id: "ingredient-1",
            name: "Oats",
            brand: null,
            defaultUnitId: "unit-g",
            calories: 380,
            proteins: 13,
            fats: 7,
            carbs: 68,
            unitConversions: [
              {
                unitId: "unit-g",
                gramsPerUnit: 1,
                unitName: "g",
                unitNamePlural: null,
              },
            ],
          },
        ]}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Oatmeal, 350 kcal" }));

    const dialog = screen.getByRole("dialog", { name: "Oatmeal" });
    expect(screen.getAllByText("Breakfast").length).toBeGreaterThan(0);
    expect(within(dialog).getByRole("button", { name: /add ingredient/i })).toBeInTheDocument();

    const amount = within(dialog).getByRole("spinbutton");
    await user.clear(amount);
    await user.type(amount, "75");
    view.rerender(
      <TestLogDayViewWithToolbar
        days={days}
        logId="log-1"
        person="PRIMARY"
        ingredientOptions={[{
          id: "ingredient-1", name: "Oats", brand: null, defaultUnitId: "unit-g",
          calories: 380, proteins: 13, fats: 7, carbs: 68,
          unitConversions: [{ unitId: "unit-g", gramsPerUnit: 1, unitName: "g", unitNamePlural: null }],
        }]}
      />,
    );
    expect(within(screen.getByRole("dialog", { name: "Oatmeal" })).getByRole("spinbutton")).toHaveValue(75);
  });

  it("keeps the draft and reports the error when saving fails", async () => {
    const user = userEvent.setup();

    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          {
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [
              {
                id: "entry-recipe-1",
                entryId: "entry-1",
                entryRecipeId: "entry-recipe-1",
                sourceRecipeId: "recipe-oatmeal",
                mealLabel: "Breakfast",
                cardKind: "recipe",
                title: "Oatmeal",
                slug: "oatmeal",
                imageUrl: null,
                calories: 350,
                proteins: 12,
                fats: 7,
                carbs: 60,
                ingredients: [
                  {
                    ingredientId: "ingredient-1",
                    ingredientName: "Oats",
                    unitId: "unit-g",
                    unitName: "g",
                    amount: 60,
                  },
                ],
              },
            ],
          },
          {
            mealType: LogMealType.LUNCH,
            label: "Lunch",
            recipes: [],
          },
          {
            mealType: LogMealType.SNACK,
            label: "Snack",
            recipes: [],
          },
          {
            mealType: LogMealType.DINNER,
            label: "Dinner",
            recipes: [],
          },
        ],
      },
    ];

    renderLogDayView(
      <TestLogDayViewWithToolbar
        days={days}
        logId="log-1"
        person="PRIMARY"
        ingredientOptions={[
          {
            id: "ingredient-1",
            name: "Oats",
            brand: null,
            defaultUnitId: "unit-g",
            calories: 380,
            proteins: 13,
            fats: 7,
            carbs: 68,
            unitConversions: [
              {
                unitId: "unit-g",
                gramsPerUnit: 1,
                unitName: "g",
                unitNamePlural: null,
              },
            ],
          },
        ]}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Oatmeal, 350 kcal" }));

    const dialog = screen.getByRole("dialog", { name: "Oatmeal" });
    expect(screen.getAllByText("Breakfast").length).toBeGreaterThan(0);
    expect(within(dialog).getByRole("button", { name: /add ingredient/i })).toBeInTheDocument();

    const amount = within(dialog).getByRole("spinbutton");
    await user.clear(amount);
    await user.type(amount, "75");
    saveLogMealActionMock.mockResolvedValueOnce({
      type: "error",
      message: "Couldn't update meal. Try again.",
    });
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(toastErrorMock).toHaveBeenCalledWith("Couldn't update meal. Try again."),
    );
    expect(screen.getByRole("spinbutton")).toHaveValue(75);
    // The button reads "Saving…" until the transition settles after the toast.
    await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
  });

  it("adds next day and navigates to new day tab URL", async () => {
    const user = userEvent.setup();
    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          {
            entryId: "entry-breakfast",
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [],
          },
          {
            entryId: "entry-lunch",
            mealType: LogMealType.LUNCH,
            label: "Lunch",
            recipes: [],
          },
          {
            entryId: "entry-snack",
            mealType: LogMealType.SNACK,
            label: "Snack",
            recipes: [],
          },
          {
            entryId: "entry-dinner",
            mealType: LogMealType.DINNER,
            label: "Dinner",
            recipes: [],
          },
        ],
      },
    ];

    renderLogDayView(<TestLogDayView days={days} logId="log-1" person="PRIMARY" />);

    await user.click(screen.getByRole("button", { name: /add day/i }));

    await waitFor(() => {
      expect(appendNextLogDayActionMock).toHaveBeenCalledWith({
        logId: "log-1",
      });
      expect(pushMock).toHaveBeenCalledWith(
        "/log/log-1?memberId=PRIMARY&day=2026-03-18",
      );
      expect(refreshMock).toHaveBeenCalled();
    });
  });

  it("does not navigate when add day collides with another owner", async () => {
    const user = userEvent.setup();
    appendNextLogDayActionMock.mockResolvedValueOnce({
      type: "date_conflict",
      dates: ["2026-03-18"],
      conflictingLogIds: ["log-2"],
      conflictingPlanIds: ["plan-2"],
    });

    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          { entryId: "entry-breakfast", mealType: LogMealType.BREAKFAST, label: "Breakfast", recipes: [] },
          { entryId: "entry-lunch", mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] },
          { entryId: "entry-snack", mealType: LogMealType.SNACK, label: "Snack", recipes: [] },
          { entryId: "entry-dinner", mealType: LogMealType.DINNER, label: "Dinner", recipes: [] },
        ],
      },
    ];

    renderLogDayView(<TestLogDayView days={days} logId="log-1" person="PRIMARY" />);
    await user.click(screen.getByRole("button", { name: /add day/i }));

    await waitFor(() => {
      expect(appendNextLogDayActionMock).toHaveBeenCalledWith({ logId: "log-1" });
      expect(pushMock).not.toHaveBeenCalledWith("/log/log-1?memberId=PRIMARY&day=2026-03-18");
    });
  });

  it("removes day and navigates to fallback day", async () => {
    const user = userEvent.setup();
    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          {
            entryId: "entry-breakfast-1",
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [],
          },
          {
            entryId: "entry-lunch-1",
            mealType: LogMealType.LUNCH,
            label: "Lunch",
            recipes: [],
          },
          {
            entryId: "entry-snack-1",
            mealType: LogMealType.SNACK,
            label: "Snack",
            recipes: [],
          },
          {
            entryId: "entry-dinner-1",
            mealType: LogMealType.DINNER,
            label: "Dinner",
            recipes: [],
          },
        ],
      },
      {
        date: new Date("2026-03-18T00:00:00.000Z"),
        dateKey: "2026-03-18",
        slots: [
          {
            entryId: "entry-breakfast-2",
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [],
          },
          {
            entryId: "entry-lunch-2",
            mealType: LogMealType.LUNCH,
            label: "Lunch",
            recipes: [],
          },
          {
            entryId: "entry-snack-2",
            mealType: LogMealType.SNACK,
            label: "Snack",
            recipes: [],
          },
          {
            entryId: "entry-dinner-2",
            mealType: LogMealType.DINNER,
            label: "Dinner",
            recipes: [],
          },
        ],
      },
    ];

    renderLogDayView(<TestLogDayView days={days} logId="log-1" person="PRIMARY" />);

    const removeButtons = screen.getAllByRole("button", {
      name: /remove day/i,
    });
    await user.click(removeButtons[0]!);

    await waitFor(() => {
      expect(removeLogDayActionMock).toHaveBeenCalledWith({
        logId: "log-1",
        dateKey: "2026-03-17",
      });
      expect(pushMock).toHaveBeenCalledWith(
        "/log/log-1?memberId=PRIMARY&day=2026-03-19",
      );
      expect(refreshMock).toHaveBeenCalled();
    });
  });

  it("shows confirmation dialog before removing a day", async () => {
    const user = userEvent.setup();
    removeLogDayActionMock.mockResolvedValueOnce({
      type: "impact_warning",
      impactedLogMealsCount: 1,
      impactedPlanMealsCount: 1,
      impactedPresetConsumptionsCount: 0,
    }).mockResolvedValueOnce({
      type: "success",
      nextDayKey: "2026-03-18",
    });

    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          { entryId: "entry-breakfast-1", mealType: LogMealType.BREAKFAST, label: "Breakfast", recipes: [] },
          { entryId: "entry-lunch-1", mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] },
          { entryId: "entry-snack-1", mealType: LogMealType.SNACK, label: "Snack", recipes: [] },
          { entryId: "entry-dinner-1", mealType: LogMealType.DINNER, label: "Dinner", recipes: [] },
        ],
      },
      {
        date: new Date("2026-03-18T00:00:00.000Z"),
        dateKey: "2026-03-18",
        slots: [
          { entryId: "entry-breakfast-2", mealType: LogMealType.BREAKFAST, label: "Breakfast", recipes: [] },
          { entryId: "entry-lunch-2", mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] },
          { entryId: "entry-snack-2", mealType: LogMealType.SNACK, label: "Snack", recipes: [] },
          { entryId: "entry-dinner-2", mealType: LogMealType.DINNER, label: "Dinner", recipes: [] },
        ],
      },
    ];

    renderLogDayView(<TestLogDayView days={days} logId="log-1" person="PRIMARY" />);
    await user.click(screen.getAllByRole("button", { name: /remove day/i })[0]!);

    expect(screen.getByText(/delete this day and its planned meals/i)).toBeInTheDocument();
    expect(removeLogDayActionMock).toHaveBeenCalledWith({ logId: "log-1", dateKey: "2026-03-17" });

    await user.click(screen.getByRole("button", { name: /^delete day$/i }));

    await waitFor(() => {
      expect(removeLogDayActionMock).toHaveBeenCalledWith({
        logId: "log-1",
        dateKey: "2026-03-17",
        force: true,
      });
    });
  });

  it("renders empty slot with add entry CTA", () => {
    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          {
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [],
          },
          {
            mealType: LogMealType.LUNCH,
            label: "Lunch",
            recipes: [],
          },
          {
            mealType: LogMealType.SNACK,
            label: "Snack",
            recipes: [],
          },
          {
            mealType: LogMealType.DINNER,
            label: "Dinner",
            recipes: [],
          },
        ],
      },
    ];

    renderLogDayView(<TestLogDayView days={days} />);

    expect(
      screen.getByRole("button", { name: /add to snack/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Drag to add").length).toBeGreaterThan(0);
  });

  it("renders slot list without mobile accordion controls", () => {
    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          {
            entryId: "entry-breakfast",
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [],
          },
          {
            entryId: "entry-lunch",
            mealType: LogMealType.LUNCH,
            label: "Lunch",
            recipes: [],
          },
          {
            entryId: "entry-snack",
            mealType: LogMealType.SNACK,
            label: "Snack",
            recipes: [],
          },
          {
            entryId: "entry-dinner",
            mealType: LogMealType.DINNER,
            label: "Dinner",
            recipes: [],
          },
        ],
      },
    ];

    renderLogDayView(
      <TestLogDayView
        days={days}
        logId="log-1"
        person="PRIMARY"
        ingredientOptions={[]}
      />,
    );

    // Without accordion controls, each empty slot CTA appears once.
    expect(
      screen.getAllByRole("button", { name: /add to breakfast/i }).length,
    ).toBe(1);
    expect(
      screen.getAllByRole("button", { name: /add to lunch/i }).length,
    ).toBe(1);
    expect(
      screen.getAllByRole("button", { name: /add to snack/i }).length,
    ).toBe(1);
    expect(
      screen.getAllByRole("button", { name: /add to dinner/i }).length,
    ).toBe(1);
  });

  it("opens the meal picker in a modal when an empty slot card is clicked", async () => {
    const user = userEvent.setup();
    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          {
            entryId: "entry-breakfast",
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [],
          },
          {
            entryId: "entry-lunch",
            mealType: LogMealType.LUNCH,
            label: "Lunch",
            recipes: [],
          },
          {
            entryId: "entry-snack",
            mealType: LogMealType.SNACK,
            label: "Snack",
            recipes: [],
          },
          {
            entryId: "entry-dinner",
            mealType: LogMealType.DINNER,
            label: "Dinner",
            recipes: [],
          },
        ],
      },
    ];

    renderLogDayView(
      <TestLogDayView
        days={days}
        logId="log-1"
        person="PRIMARY"
        recipeOptions={[
          {
            id: "recipe-1",
            name: "Banana pancakes",
            kind: "repository",
            initialRows: [],
          },
        ]}
        ingredientOptions={[]}
      />,
    );

    await user.click(screen.getByRole("button", { name: /add to snack/i }));

    const dialog = screen.getByRole("dialog", { name: "Add to snack" });
    expect(within(dialog).getByText("New custom meal (Custom snack)")).toBeInTheDocument();
    expect(within(dialog).getByText("Banana pancakes")).toBeInTheDocument();
  });

  it('does not show Create "..." when creation is unavailable', async () => {
    const user = userEvent.setup();
    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          {
            entryId: "entry-breakfast",
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [],
          },
          {
            entryId: "entry-lunch",
            mealType: LogMealType.LUNCH,
            label: "Lunch",
            recipes: [],
          },
          {
            entryId: "entry-snack",
            mealType: LogMealType.SNACK,
            label: "Snack",
            recipes: [],
          },
          {
            entryId: "entry-dinner",
            mealType: LogMealType.DINNER,
            label: "Dinner",
            recipes: [],
          },
        ],
      },
    ];

    renderLogDayView(
      <TestLogDayView
        days={days}
        logId="log-1"
        person="PRIMARY"
        ingredientOptions={[
          {
            id: "ingredient-1",
            name: "Oats",
            brand: null,
            defaultUnitId: "unit-g",
            calories: 380,
            proteins: 13,
            fats: 7,
            carbs: 68,
            unitConversions: [
              {
                unitId: "unit-g",
                gramsPerUnit: 1,
                unitName: "g",
                unitNamePlural: null,
              },
            ],
          },
        ]}
      />,
    );

    await user.click(screen.getByRole("button", { name: /add to snack/i }));
    await user.click(screen.getByText("New custom meal (Custom snack)"));
    await user.click(
      screen.getAllByRole("button", { name: /add ingredient/i })[0]!,
    );
    // Adding an ingredient opens its search, focused and ready to type.
    expect(screen.getByPlaceholderText("Search ingredient…")).toHaveFocus();
    await user.type(
      screen.getByPlaceholderText("Search ingredient…"),
      "cottage chee",
    );

    expect(screen.queryByText('Create "cottage chee"')).not.toBeInTheDocument();
  });

  it("keeps inline editor context stable while searching ingredients", async () => {
    const user = userEvent.setup();
    const days: LogDayData[] = [
      {
        date: new Date("2026-03-17T00:00:00.000Z"),
        dateKey: "2026-03-17",
        slots: [
          {
            entryId: "entry-breakfast",
            mealType: LogMealType.BREAKFAST,
            label: "Breakfast",
            recipes: [],
          },
          {
            entryId: "entry-lunch",
            mealType: LogMealType.LUNCH,
            label: "Lunch",
            recipes: [],
          },
          {
            entryId: "entry-snack",
            mealType: LogMealType.SNACK,
            label: "Snack",
            recipes: [],
          },
          {
            entryId: "entry-dinner",
            mealType: LogMealType.DINNER,
            label: "Dinner",
            recipes: [],
          },
        ],
      },
    ];

    renderLogDayView(
      <TestLogDayView
        days={days}
        logId="log-1"
        person="PRIMARY"
        ingredientOptions={[]}
        ingredientFormDependencies={ingredientFormDependencies}
      />,
    );

    await user.click(screen.getByRole("button", { name: /add to snack/i }));
    await user.click(screen.getByText("New custom meal (Custom snack)"));
    await user.click(
      screen.getAllByRole("button", { name: /add ingredient/i })[0]!,
    );
    // Adding an ingredient opens its search, focused and ready to type.
    expect(screen.getByPlaceholderText("Search ingredient…")).toHaveFocus();
    await user.type(
      screen.getByPlaceholderText("Search ingredient…"),
      "cottage chee",
    );
    expect(screen.getByText('Create "cottage chee"')).toBeInTheDocument();
    expect(screen.getAllByText("Snack").length).toBeGreaterThan(0);
  });
});

describe("date-based Log navigation", () => {
  const dayOf = (key: string): LogDayData => ({ date: new Date(`${key}T00:00:00.000Z`), dateKey: key, slots: [] });
  const household = (names: string[]) =>
    names.map((name, index) => ({
      id: `member-${index}`,
      name,
      isSelf: index === 0,
      sortOrder: index,
      portionMultiplier: 1,
    }));

  function renderNavigation(props: Partial<ComponentProps<typeof LogDayView>> = {}) {
    return renderLogDayView(
      <TestLogDayView
        days={[dayOf("2026-03-16"), dayOf("2026-03-17")]}
        calendarNavigation
        hideDayPersonInHeader
        allowDayManagement={false}
        initialSelectedDayKey="2026-03-17"
        familyMembers={household(["Jagoda", "Nelson", "Zofia"])}
        familyMemberId="member-0"
        {...props}
      />,
    );
  }

  beforeEach(() => {
    vi.clearAllMocks();
    filterState.pending = false;
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ["toolbar", toolbarLayout],
    ["context", contextLayout],
  ] as const)("steps one day with the arrows (%s layout)", async (_name, layout) => {
    const user = userEvent.setup();
    renderNavigation();

    await user.click(layout().getByRole("button", { name: "Previous day" }));
    expect(pushMock).toHaveBeenLastCalledWith("/log?day=2026-03-16&view=day&memberId=member-0");
    await user.click(layout().getByRole("button", { name: "Next day" }));
    expect(pushMock).toHaveBeenLastCalledWith("/log?day=2026-03-18&view=day&memberId=member-0");
  });

  it("steps a Summary range by its own length", async () => {
    const user = userEvent.setup();
    renderNavigation({ initialViewMode: "summary", summaryRange: { start: "2026-03-11", end: "2026-03-17" } });

    await user.click(contextLayout().getByRole("button", { name: "Previous period" }));
    expect(pushMock).toHaveBeenLastCalledWith(
      "/log?view=summary&day=2026-03-17&from=2026-03-04&to=2026-03-10&memberId=member-0",
    );
  });

  it("pages a 30-day Summary range by 30 days", async () => {
    const user = userEvent.setup();
    renderNavigation({ initialViewMode: "summary", summaryRange: { start: "2026-02-16", end: "2026-03-17" } });

    await user.click(toolbarLayout().getByRole("button", { name: "Next period" }));
    expect(pushMock).toHaveBeenLastCalledWith(
      "/log?view=summary&day=2026-03-17&from=2026-03-18&to=2026-04-16&memberId=member-0",
    );
  });

  it("offers Today only on another day, in the row after the arrows", async () => {
    const user = userEvent.setup();
    const view = renderNavigation();
    expect(contextLayout().queryByRole("button", { name: "Today" })).not.toBeInTheDocument();
    expect(toolbarLayout().queryByRole("button", { name: "Today" })).not.toBeInTheDocument();

    view.rerender(
      <TestLogDayView
        days={[dayOf("2026-03-16"), dayOf("2026-03-17")]}
        calendarNavigation
        hideDayPersonInHeader
        allowDayManagement={false}
        initialSelectedDayKey="2026-03-16"
        familyMembers={household(["Jagoda", "Nelson", "Zofia"])}
        familyMemberId="member-0"
      />,
    );
    const row = contextLayout().getByRole("button", { name: "Today" });
    // Appearing after the arrows means it can never push them sideways.
    expect(contextLayout().getByRole("button", { name: "Next day" }).compareDocumentPosition(row)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    await user.click(row);
    expect(pushMock).toHaveBeenLastCalledWith("/log?day=2026-03-17&view=day&memberId=member-0");
  });

  it("offers Today inside the date calendar and disables it on today", async () => {
    const user = userEvent.setup();
    renderNavigation();
    await user.click(toolbarLayout().getByRole("button", { name: /^Log day:/ }));
    expect(screen.getByRole("button", { name: "Today" })).toBeDisabled();
  });

  it("starts calendar weeks on Monday", async () => {
    const user = userEvent.setup();
    renderNavigation();
    await user.click(toolbarLayout().getByRole("button", { name: /^Log day:/ }));
    expect(screen.getAllByRole("columnheader", { hidden: true }).map((header) => header.textContent)).toEqual([
      "M", "T", "W", "T", "F", "S", "S",
    ]);
  });

  it("labels today, other days, other years and one-day ranges", () => {
    const view = renderNavigation();
    expect(contextLayout().getByRole("button", { name: "Jagoda, Today. Change person or date" })).toBeInTheDocument();
    expect(toolbarLayout().getByRole("button", { name: /^Log day: Tuesday 17 March 2026/ })).toHaveTextContent("Today, 17 Mar");

    view.rerender(
      <TestLogDayView
        days={[dayOf("2025-12-29")]}
        calendarNavigation
        hideDayPersonInHeader
        allowDayManagement={false}
        initialSelectedDayKey="2025-12-29"
        familyMembers={household(["Jagoda", "Nelson"])}
        familyMemberId="member-0"
      />,
    );
    expect(contextLayout().getByRole("button", { name: "Jagoda, Mon 29 Dec 2025. Change person or date" })).toBeInTheDocument();

    view.rerender(
      <TestLogDayView
        days={[dayOf("2026-03-17")]}
        calendarNavigation
        hideDayPersonInHeader
        allowDayManagement={false}
        initialSelectedDayKey="2026-03-17"
        initialViewMode="summary"
        summaryRange={{ start: "2026-03-17", end: "2026-03-17" }}
        familyMembers={household(["Jagoda", "Nelson"])}
        familyMemberId="member-0"
      />,
    );
    expect(contextLayout().getByRole("button", { name: "Jagoda, 17 Mar. Change person or date" })).toBeInTheDocument();

    view.rerender(
      <TestLogDayView
        days={[dayOf("2026-03-17")]}
        calendarNavigation
        hideDayPersonInHeader
        allowDayManagement={false}
        initialSelectedDayKey="2026-03-17"
        initialViewMode="summary"
        summaryRange={{ start: "2025-12-29", end: "2026-01-04" }}
        familyMembers={household(["Jagoda", "Nelson"])}
        familyMemberId="member-0"
      />,
    );
    expect(contextLayout().getByRole("button", { name: /Jagoda, 29 Dec 2025 – 4 Jan 2026/ })).toBeInTheDocument();
  });

  it("switches person from the toolbar Select and keeps the day and view", async () => {
    const user = userEvent.setup();
    renderNavigation();

    await user.click(toolbarLayout().getByRole("combobox", { name: "Log person" }));
    await user.click(await screen.findByRole("option", { name: "Nelson" }));
    expect(pushMock).toHaveBeenLastCalledWith("/log?view=day&day=2026-03-17&memberId=member-1");
  });

  it("switches person from the Context panel and closes it", async () => {
    const user = userEvent.setup();
    renderNavigation({ initialViewMode: "summary", summaryRange: { start: "2026-03-11", end: "2026-03-17" } });

    await user.click(contextLayout().getByRole("button", { name: /Change person or date/ }));
    await user.click(await screen.findByRole("button", { name: "Zofia" }));
    expect(pushMock).toHaveBeenLastCalledWith(
      "/log?view=summary&day=2026-03-17&from=2026-03-11&to=2026-03-17&memberId=member-2",
    );
    expect(screen.queryByRole("button", { name: "Zofia" })).not.toBeInTheDocument();
  });

  it("announces the current person in the list", async () => {
    const user = userEvent.setup();
    renderNavigation();
    await user.click(contextLayout().getByRole("button", { name: /Change person or date/ }));
    expect(await screen.findByRole("button", { name: "Jagoda", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nelson", pressed: false })).toBeInTheDocument();
  });

  it("names people without a name You or Family member N", async () => {
    const user = userEvent.setup();
    renderNavigation({ familyMembers: household(["", "  ", "Zofia"]) });

    expect(contextLayout().getByRole("button", { name: "You, Today. Change person or date" })).toBeInTheDocument();
    await user.click(contextLayout().getByRole("button", { name: /Change person or date/ }));
    expect(await screen.findByRole("button", { name: "You", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Family member 1" })).toBeInTheDocument();
  });

  it("shows no person control for a one-person household", () => {
    renderNavigation({ familyMembers: household(["Jagoda"]) });
    expect(toolbarLayout().queryByRole("combobox", { name: "Log person" })).not.toBeInTheDocument();
    expect(contextLayout().getByRole("button", { name: /^Log day: Tuesday 17 March 2026/ })).toBeInTheDocument();
  });

  describe("people search", () => {
    const manyPeople = [
      "Jagoda",
      "Nelson",
      "Maximilian-Alexander Wiśniewski-Kowalski",
      "Ana Sofía",
      "Wujek Bartłomiej Żółkiewski",
      "Bartholomew Fitzgerald III",
      "👩🏽‍🍳 Ola",
    ];

    it("appears only from seven people", async () => {
      const user = userEvent.setup();
      const view = renderNavigation({ familyMembers: household(manyPeople.slice(0, 6)) });
      await user.click(contextLayout().getByRole("button", { name: /Change person or date/ }));
      expect(screen.queryByRole("combobox", { name: "Search people" })).not.toBeInTheDocument();
      await user.keyboard("{Escape}");
      view.unmount();

      renderNavigation({ familyMembers: household(manyPeople) });
      await user.click(contextLayout().getByRole("button", { name: /Change person or date/ }));
      expect(await screen.findByRole("combobox", { name: "Search people" })).toBeInTheDocument();
    });

    it.each([
      ["wisn", "Maximilian-Alexander Wiśniewski-Kowalski"],
      ["zolk", "Wujek Bartłomiej Żółkiewski"],
      ["sofia", "Ana Sofía"],
      ["bartlo", "Wujek Bartłomiej Żółkiewski"],
      ["ola", "👩🏽‍🍳 Ola"],
    ])("finds %s without needing accents or matching mid-word", async (query, expected) => {
      const user = userEvent.setup();
      renderNavigation({ familyMembers: household(manyPeople) });
      await user.click(contextLayout().getByRole("button", { name: /Change person or date/ }));
      await user.type(await screen.findByRole("combobox", { name: "Search people" }), query);
      // "ola" must not match inside "Bartholomew"; each query leaves exactly one person.
      const options = screen.getAllByRole("option");
      expect(options).toHaveLength(1);
      expect(options[0]).toHaveAccessibleName(expected);
    });

    it("says when nobody matches", async () => {
      const user = userEvent.setup();
      renderNavigation({ familyMembers: household(manyPeople) });
      await user.click(contextLayout().getByRole("button", { name: /Change person or date/ }));
      await user.type(await screen.findByRole("combobox", { name: "Search people" }), "qqq");
      expect(screen.getByText("No one by that name")).toBeInTheDocument();
    });
  });

  it("keeps the range and explains when a chosen range is over 92 days", async () => {
    const user = userEvent.setup();
    renderNavigation({ initialViewMode: "summary", summaryRange: { start: "2026-03-11", end: "2026-03-17" } });

    await user.click(contextLayout().getByRole("button", { name: /Change person or date/ }));
    await user.click(screen.getByRole("button", { name: /\b1 march 2026/i }));
    for (let month = 0; month < 4; month += 1) await user.click(screen.getAllByRole("button", { name: "Next" })[0]!);
    await user.click(screen.getByRole("button", { name: /\b1 july 2026/i }));

    expect(toastErrorMock).toHaveBeenCalledWith("Choose up to 92 days");
    expect(pushMock).not.toHaveBeenCalled();
    // Still open, still the previous range.
    expect(contextLayout().getByRole("button", { name: /Jagoda, 11 – 17 Mar/ })).toBeInTheDocument();
  });

  it("navigates to a range of up to 92 days", async () => {
    const user = userEvent.setup();
    renderNavigation({ initialViewMode: "summary", summaryRange: { start: "2026-03-11", end: "2026-03-17" } });

    await user.click(contextLayout().getByRole("button", { name: /Change person or date/ }));
    await user.click(screen.getByRole("button", { name: /\b2 march 2026/i }));
    await user.click(screen.getByRole("button", { name: /\b20 march 2026/i }));
    expect(pushMock).toHaveBeenLastCalledWith(
      "/log?view=summary&day=2026-03-17&from=2026-03-02&to=2026-03-20&memberId=member-0",
    );
  });

  it("moves Print / Save PDF into the header actions in Summary", () => {
    renderNavigation({ initialViewMode: "summary", summaryRange: { start: "2026-03-11", end: "2026-03-17" } });

    // The navigation row no longer carries Print.
    expect(screen.queryByRole("button", { name: "Print / Save PDF" })).not.toBeInTheDocument();
    const print = setTopbarConfigMock.mock.calls.at(-1)?.[0].actions[0];
    expect(print).toMatchObject({ id: "print", label: "Print / Save PDF", size: "icon", disabled: false });

    const printMock = vi.spyOn(window, "print").mockImplementation(() => {});
    print.onClick();
    expect(printMock).toHaveBeenCalledOnce();
    printMock.mockRestore();
  });

  it("has no header Print action in Day view and disables it while loading", () => {
    const view = renderNavigation();
    expect(setTopbarConfigMock.mock.calls.at(-1)?.[0].actions).toEqual([]);

    filterState.pending = true;
    view.rerender(
      <TestLogDayView
        days={[dayOf("2026-03-17")]}
        calendarNavigation
        hideDayPersonInHeader
        allowDayManagement={false}
        initialSelectedDayKey="2026-03-17"
        initialViewMode="summary"
        summaryRange={{ start: "2026-03-11", end: "2026-03-17" }}
        familyMembers={household(["Jagoda", "Nelson"])}
        familyMemberId="member-0"
      />,
    );
    expect(setTopbarConfigMock.mock.calls.at(-1)?.[0].actions[0]).toMatchObject({ id: "print", disabled: true });
  });
});
