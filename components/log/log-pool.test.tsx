import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DndContext } from "@dnd-kit/core";
import { LogMealType } from "@/src/generated/enums";
import type { PlannerPoolGroupedCardData } from "@/lib/log/view-model";
import { LogPool } from "./log-pool";

const item: PlannerPoolGroupedCardData = {
  id: "recipe:oats",
  planSlotId: "slot-1",
  date: new Date("2026-03-17T00:00:00.000Z"),
  dateKey: "2026-03-17",
  mealType: LogMealType.BREAKFAST,
  mealLabel: "Breakfast",
  title: "Overnight oats",
  sourceRecipeId: "oats",
  imageUrl: null,
  ingredients: [],
  count: 2,
};

describe("LogPool", () => {
  it("shows the heading and cards without a fold", () => {
    render(
      <DndContext>
        <LogPool items={[item]} hasPlan />
      </DndContext>,
    );

    expect(screen.getByRole("heading", { name: "Planned meals" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Planned meals" })).not.toBeInTheDocument();
    expect(screen.getByText("Overnight oats")).toBeVisible();
    expect(screen.getByText("x2")).toBeVisible();
  });

  it("tells a finished day apart from a day without a plan", () => {
    const view = render(<LogPool items={[]} hasPlan />);
    expect(screen.getByRole("status")).toHaveTextContent("All planned meals logged");

    view.rerender(<LogPool items={[]} hasPlan={false} />);
    expect(screen.getByRole("status")).toHaveTextContent("No meals planned for this day");
    expect(screen.queryByText(/pool/i)).not.toBeInTheDocument();
  });
});
