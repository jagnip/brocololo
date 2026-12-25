import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WeekPicker } from "./date-range-picker";

const value = { start: "2026-12-19", end: "2026-12-25" };

function renderPicker(dismissOnOutsideClick: boolean) {
  return render(
    <div>
      <WeekPicker
        compact
        value={value}
        onChange={vi.fn()}
        dismissOnOutsideClick={dismissOnOutsideClick}
      />
    </div>,
  );
}

// Clicks on blank page area (no focusable target) are what leave non-modal popovers open.
describe("WeekPicker outside clicks", () => {
  it("closes the calendar when dismissOnOutsideClick is set", async () => {
    const user = userEvent.setup();
    renderPicker(true);
    await user.click(screen.getByRole("button", { name: /calendar/i }));
    expect(await screen.findByRole("dialog", { hidden: true })).toBeInTheDocument();

    await user.click(document.body);
    await waitFor(() => expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument());
  });

  it("keeps the calendar open by default so dialogs behave as before", async () => {
    const user = userEvent.setup();
    renderPicker(false);
    await user.click(screen.getByRole("button", { name: /calendar/i }));
    expect(await screen.findByRole("dialog", { hidden: true })).toBeInTheDocument();

    await user.click(document.body);
    expect(screen.getByRole("dialog", { hidden: true })).toBeInTheDocument();
  });
});
