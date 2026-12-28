import { DndContext, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { LogMealType } from "@/src/generated/enums";
import { LOG_POINTER_SENSOR_OPTIONS, LogRecipeCard } from "./log-recipe-card";

function TestCard({ onClick, onRemove }: { onClick: () => void; onRemove: () => void }) {
  const sensors = useSensors(useSensor(PointerSensor, LOG_POINTER_SENSOR_OPTIONS));
  return (
    <DndContext sensors={sensors}>
      <LogRecipeCard
        dragSource={{ entryId: "entry", dateKey: "2026-03-17", mealType: LogMealType.BREAKFAST, cardId: "recipe" }}
        mealSlotLabel="Breakfast"
        title="Oatmeal"
        slug={null}
        imageUrl={null}
        calories={0}
        proteins={0}
        fats={0}
        carbs={0}
        onClick={onClick}
        onRemove={onRemove}
      />
    </DndContext>
  );
}

it("opens a draggable card on click and keeps its action separate", async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  const onRemove = vi.fn();
  render(<TestCard onClick={onClick} onRemove={onRemove} />);
  await user.click(screen.getByText("Oatmeal"));
  expect(onClick).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "Remove from slot" }));
  expect(onRemove).toHaveBeenCalledOnce();
  expect(onClick).toHaveBeenCalledOnce();
});
