import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LogNavigationControls } from "./log-navigation-controls";

vi.mock("@/components/ui/calendar-rac", () => ({
  Calendar: () => <button type="button">Calendar</button>,
  RangeCalendar: () => <button type="button">Calendar</button>,
}));

describe("LogNavigationControls", () => {
  it.each([2, 6])("allows keyboard selection without search for %i people", async (count) => {
    const user = userEvent.setup();
    const onPersonChange = vi.fn();
    const familyMembers = Array.from({ length: count }, (_, index) => ({
      id: `person-${index}`,
      name: `Person ${index}`,
      isSelf: index === 0,
      sortOrder: index,
      portionMultiplier: 1,
    }));
    render(
      <LogNavigationControls
        view="day"
        familyMembers={familyMembers}
        personId="person-0"
        onPersonChange={onPersonChange}
        dayKey="2026-12-30"
        onDayChange={vi.fn()}
        range={{ start: "2026-12-24", end: "2026-12-30" }}
        onRangeChange={vi.fn()}
      />,
    );

    const trigger = screen.getByRole("button", { name: /Person 0, .*Change person or date/ });
    trigger.focus();
    await user.keyboard("{Enter}");
    const group = await screen.findByRole("group", { name: "Person" });
    expect(screen.queryByPlaceholderText("e.g. Nelson")).not.toBeInTheDocument();
    expect(within(group).getByRole("button", { name: "Person 0" })).toHaveFocus();
    await user.keyboard("{Tab}{Enter}");
    expect(onPersonChange).toHaveBeenCalledWith("person-1");
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});
