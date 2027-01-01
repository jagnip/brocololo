import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LogPool } from "./log-pool";

const viewport = vi.hoisted(() => ({ isMobile: true }));

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => viewport.isMobile,
}));

describe("LogPool", () => {
  it("tells a finished day apart from a day without a plan", () => {
    viewport.isMobile = false;
    const { rerender } = render(<LogPool items={[]} hasPlan />);
    expect(screen.getByRole("status")).toHaveTextContent("All planned meals logged");

    rerender(<LogPool items={[]} hasPlan={false} />);
    expect(screen.getByRole("status")).toHaveTextContent("No meals planned for this day");
    expect(screen.queryByText(/pool/i)).not.toBeInTheDocument();
  });

  beforeEach(() => {
    viewport.isMobile = true;
  });

  it("starts collapsed on phones and can expand and collapse", async () => {
    const user = userEvent.setup();
    render(<LogPool items={[]} hasPlan />);

    const trigger = screen.getByRole("button", { name: "Planned meals" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("All planned meals logged")).not.toBeInTheDocument();

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("All planned meals logged")).toBeVisible();

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("All planned meals logged")).not.toBeInTheDocument();
  });

  it("keeps planned meals expanded on larger screens", () => {
    viewport.isMobile = false;
    render(<LogPool items={[]} hasPlan />);

    expect(screen.getByRole("heading", { name: "Planned meals" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Planned meals" })).not.toBeInTheDocument();
    expect(screen.getByText("All planned meals logged")).toBeVisible();
  });

  it("keeps the phone collapsed state when resizing to desktop and back", () => {
    const view = render(<LogPool items={[]} hasPlan />);

    viewport.isMobile = false;
    view.rerender(<LogPool items={[]} hasPlan />);
    expect(screen.getByText("All planned meals logged")).toBeVisible();

    viewport.isMobile = true;
    view.rerender(<LogPool items={[]} hasPlan />);
    expect(screen.getByRole("button", { name: "Planned meals" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("All planned meals logged")).not.toBeInTheDocument();
  });

  it("distinguishes a week without a plan from an exhausted pool", () => {
    viewport.isMobile = false;
    const view = render(<LogPool items={[]} hasPlan={false} />);
    expect(screen.getByText("No meals planned for this day")).toBeVisible();
    expect(screen.queryByText("All planned meals logged")).not.toBeInTheDocument();

    view.rerender(<LogPool items={[]} hasPlan />);
    expect(screen.getByText("All planned meals logged")).toBeVisible();
  });
});
