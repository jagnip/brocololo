import { render, screen, within } from "@testing-library/react";
import { useState } from "react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { LogMealType } from "@/src/generated/enums";
import type { LogDayData, LogSlotData } from "@/lib/log/view-model";
import { LogPlanSummary } from "./log-plan-summary";

function makeSlots(withBreakfast: boolean): LogSlotData[] {
  return [
    {
      mealType: LogMealType.BREAKFAST,
      label: "Breakfast",
      recipes: withBreakfast
        ? [
            {
              id: "breakfast-1",
              entryRecipeId: "breakfast-1",
              sourceRecipeId: "recipe-1",
              mealLabel: "Breakfast",
              cardKind: "recipe",
              title: "Oatmeal",
              slug: "oatmeal",
              imageUrl: null,
              calories: 450,
              proteins: 20,
              fats: 15,
              carbs: 60,
            },
          ]
        : [],
    },
    { mealType: LogMealType.LUNCH, label: "Lunch", recipes: [] },
    { mealType: LogMealType.SNACK, label: "Snack", recipes: [] },
    { mealType: LogMealType.DINNER, label: "Dinner", recipes: [] },
  ];
}

const days: LogDayData[] = [
  {
    date: new Date("2026-03-17T00:00:00.000Z"),
    dateKey: "2026-03-17",
    slots: makeSlots(true),
  },
  {
    date: new Date("2026-03-18T00:00:00.000Z"),
    dateKey: "2026-03-18",
    slots: makeSlots(false),
  },
];

function TestSummary({ days }: { days: LogDayData[] }) {
  const [excludedDayKeys, setExcludedDayKeys] = useState<Set<string>>(() => new Set());
  return <LogPlanSummary days={days} excludedDayKeys={excludedDayKeys} onExcludedDayKeysChange={setExcludedDayKeys} />;
}

describe("LogPlanSummary", () => {
  it("shows selected-person averages and every plan day", () => {
    render(<TestSummary days={days} />);

    expect(screen.getAllByText("450 kcal")).toHaveLength(2);
    // Empty days show dashes in the four metric cells; "(no entries)" stays for screen readers.
    expect(screen.getAllByText("—")).toHaveLength(4);
    expect(screen.getByText("(no entries)")).toBeInTheDocument();

    const averages = screen.getByRole("region", { name: "Average daily nutrition" });
    expect(Array.from(averages.querySelectorAll("p"), (element) => element.textContent)).toEqual([
      "Calories", "450 kcal",
      "Fat", "15.0 g",
      "Carbs", "60.0 g",
      "Protein", "20.0 g",
    ]);

    const headers = screen.getByText("Date").parentElement!;
    expect(Array.from(headers.children, (element) => element.textContent)).toEqual([
      "Date", "Calories", "Fat", "Carbs", "Protein",
    ]);

    const rows = within(screen.getByRole("list", { name: "Daily nutrition statistics" })).getAllByRole("listitem");
    expect(Array.from(rows[0]!.querySelectorAll("p"), (element) => element.textContent)).toEqual([
      "Calories450 kcal", "Fat15.0 g", "Carbs60.0 g", "Protein20.0 g",
    ]);
  });

  it("groups ingredient quantities under their recipe and keeps standalone ingredients separate", () => {
    const loggedDay: LogDayData = {
      ...days[0]!,
      slots: makeSlots(true),
    };
    loggedDay.slots[0]!.recipes[0]!.ingredients = [
      { ingredientId: "oats", ingredientName: "Oats", unitId: "g", unitName: "g", amount: 60 },
      { ingredientId: "milk", ingredientName: "Milk", unitId: "ml", unitName: "ml", amount: 200 },
    ];
    loggedDay.slots[2]!.recipes = [{
      ...loggedDay.slots[0]!.recipes[0]!,
      id: "custom-snack",
      entryRecipeId: null,
      sourceRecipeId: null,
      cardKind: "custom",
      title: "Custom snack",
      ingredients: [
        { ingredientId: "apple", ingredientName: "Apple", unitId: "piece", unitName: "piece", amount: 1 },
      ],
    }];

    render(<TestSummary days={[loggedDay]} />);

    const recipeIngredients = screen.getByRole("list", { name: "Oatmeal ingredients", hidden: true });
    expect(within(recipeIngredients).getByText("Oats")).toBeInTheDocument();
    expect(within(recipeIngredients).getByText("60 g")).toBeInTheDocument();
    expect(within(recipeIngredients).getByText("Milk")).toBeInTheDocument();
    expect(within(recipeIngredients).getByText("200 ml")).toBeInTheDocument();
    expect(within(recipeIngredients).queryByText("Apple")).not.toBeInTheDocument();
    const standaloneIngredients = screen.getByRole("list", { name: "Snack ingredients without a recipe", hidden: true });
    expect(within(standaloneIngredients).getByText("Apple")).toBeInTheDocument();
    expect(within(standaloneIngredients).getByText("1 piece")).toBeInTheDocument();
    expect(screen.queryByText("Custom snack")).not.toBeInTheDocument();
    expect(screen.queryByText(/Planned meals still waiting/)).not.toBeInTheDocument();
  });

  it("defaults to all days and uses selection for averages and the food report", async () => {
    const user = userEvent.setup();
    const secondDay = { ...days[1]!, slots: makeSlots(true) };
    secondDay.slots[0]!.recipes[0] = {
      ...secondDay.slots[0]!.recipes[0]!,
      title: "Toast",
      calories: 150,
      proteins: 10,
      fats: 5,
      carbs: 20,
    };
    render(<TestSummary days={[days[0]!, secondDay]} />);

    expect(screen.getByRole("checkbox", { name: "Select all days" })).toBeChecked();
    expect(screen.queryByRole("heading", { name: "Daily averages" })).not.toBeInTheDocument();
    expect(screen.queryByText(/days selected/)).not.toBeInTheDocument();
    expect(screen.getByText("300 kcal")).toBeInTheDocument();
    expect(screen.getByText("Toast")).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: "Include Wed 18 Mar" }));

    expect(screen.getAllByText("450 kcal")).toHaveLength(2);
    expect(screen.getByRole("checkbox", { name: "Select all days" })).toBePartiallyChecked();
    expect(screen.queryByText("Toast")).not.toBeInTheDocument();
    const rows = within(screen.getByRole("list", { name: "Daily nutrition statistics" })).getAllByRole("listitem");
    expect(rows[1]).toHaveAttribute("data-selected", "false");

    await user.click(screen.getByRole("checkbox", { name: "Select all days" }));
    expect(screen.getByText("300 kcal")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Select all days" }));
    expect(screen.getAllByText("--")).toHaveLength(4);
    expect(screen.queryByText(/Select at least one day/)).not.toBeInTheDocument();
    expect(screen.queryByText("Oatmeal")).not.toBeInTheDocument();
  });
});
