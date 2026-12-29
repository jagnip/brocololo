import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TopbarProvider, useReportSaving } from "@/components/context/topbar-context";
import { TopbarSaveStatus } from "./topbar-save-status";

function Saver({ saving }: { saving: boolean }) {
  useReportSaving("test", saving);
  return null;
}

function renderWith(saving: boolean) {
  return (
    <TopbarProvider>
      <Saver saving={saving} />
      <TopbarSaveStatus />
    </TopbarProvider>
  );
}

describe("TopbarSaveStatus", () => {
  afterEach(() => vi.useRealTimers());

  it("is idle until a background save starts", () => {
    render(renderWith(false));
    expect(screen.getByRole("status")).toHaveAttribute("data-phase", "idle");
  });

  it("shows saving, then saved, then goes idle", () => {
    vi.useFakeTimers();
    const { rerender } = render(renderWith(true));
    expect(screen.getByRole("status")).toHaveAttribute("data-phase", "saving");
    expect(screen.getByRole("status")).toHaveTextContent("Saving…");

    rerender(renderWith(false));
    expect(screen.getByRole("status")).toHaveAttribute("data-phase", "saved");
    expect(screen.getByRole("status")).toHaveTextContent("Saved");

    act(() => vi.advanceTimersByTime(1500));
    expect(screen.getByRole("status")).toHaveAttribute("data-phase", "idle");
  });

  it("does nothing outside the app shell", () => {
    expect(() => render(<Saver saving />)).not.toThrow();
  });
});
