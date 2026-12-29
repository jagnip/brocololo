import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { LogDayData } from "@/lib/log/view-model";
import { getLogWeekDates, toLogDateKey } from "@/lib/log/week";
import { LogWeekStrip } from "./log-week-strip";

function weekOf(anchorKey: string, loggedKeys: string[] = []): LogDayData[] {
  return getLogWeekDates(new Date(`${anchorKey}T00:00:00.000Z`)).map((date) => {
    const dateKey = toLogDateKey(date);
    return {
      date,
      dateKey,
      slots: [],
      presetConsumptions: loggedKeys.includes(dateKey)
        ? [{ id: "p1" } as NonNullable<LogDayData["presetConsumptions"]>[number]]
        : [],
    };
  });
}

describe("LogWeekStrip", () => {
  it("marks the selected day and logged days", () => {
    render(
      <LogWeekStrip days={weekOf("2026-03-18", ["2026-03-16"])} selectedDayKey="2026-03-18" onSelectDay={vi.fn()} />,
    );

    const days = screen.getAllByRole("listitem");
    expect(days).toHaveLength(7);
    expect(screen.getByRole("button", { name: /^Wednesday 18 Mar/ })).toHaveAttribute("aria-current", "date");
    expect(screen.getByRole("button", { name: /^Monday 16 Mar.*logged$/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Tuesday 17 Mar$/ })).not.toHaveAttribute("aria-current");
  });

  it("selects a day with one tap and moves by whole weeks", async () => {
    const user = userEvent.setup();
    const onSelectDay = vi.fn();
    render(<LogWeekStrip days={weekOf("2026-03-18")} selectedDayKey="2026-03-18" onSelectDay={onSelectDay} />);

    await user.click(screen.getByRole("button", { name: /^Friday 20 Mar/ }));
    expect(onSelectDay).toHaveBeenLastCalledWith("2026-03-20");

    await user.click(screen.getByRole("button", { name: "Previous week" }));
    expect(onSelectDay).toHaveBeenLastCalledWith("2026-03-11");

    await user.click(screen.getByRole("button", { name: "Next week" }));
    expect(onSelectDay).toHaveBeenLastCalledWith("2026-03-25");
  });

  it("offers Today only when another day is selected", async () => {
    const user = userEvent.setup();
    const onSelectDay = vi.fn();
    const todayKey = toLogDateKey(new Date());
    const { rerender } = render(
      <LogWeekStrip days={weekOf(todayKey)} selectedDayKey={todayKey} onSelectDay={onSelectDay} />,
    );
    expect(screen.queryByRole("button", { name: "Today" })).not.toBeInTheDocument();

    rerender(<LogWeekStrip days={weekOf("2026-03-18")} selectedDayKey="2026-03-18" onSelectDay={onSelectDay} />);
    await user.click(screen.getByRole("button", { name: "Today" }));
    expect(onSelectDay).toHaveBeenLastCalledWith(todayKey);
  });
});
