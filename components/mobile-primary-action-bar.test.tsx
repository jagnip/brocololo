import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { getMobilePrimaryAction, type TopbarConfig } from "@/components/context/topbar-context";
import { MobilePrimaryActionBar } from "./mobile-primary-action-bar";

const topbar: { config: TopbarConfig | null } = { config: null };

vi.mock("@/components/context/topbar-context", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/context/topbar-context")>();
  return { ...actual, useTopbar: () => topbar };
});

describe("getMobilePrimaryAction", () => {
  it("picks the filled text action, not outline or icon actions", () => {
    const save = { id: "save", label: "Save plan", variant: "default" as const };
    expect(
      getMobilePrimaryAction([{ id: "clear", label: "Clear plan", variant: "outline" }, save]),
    ).toBe(save);
    expect(
      getMobilePrimaryAction([{ id: "create", label: "Create plan", variant: "default", icon: <span /> }]),
    ).toBeNull();
    expect(getMobilePrimaryAction([{ id: "add", label: "Add list", variant: "outline" }])).toBeNull();
  });
});

describe("MobilePrimaryActionBar", () => {
  it("renders nothing when the page has no primary text action", () => {
    topbar.config = { actions: [{ id: "clear", label: "Clear plan", variant: "outline" }] };
    render(<MobilePrimaryActionBar />);
    expect(screen.queryByTestId("mobile-primary-action-bar")).not.toBeInTheDocument();
  });

  it("docks the primary action and runs it", () => {
    const onClick = vi.fn();
    topbar.config = {
      actions: [
        { id: "clear", label: "Clear plan", variant: "outline" },
        { id: "save", label: "Save plan", variant: "default", onClick },
      ],
    };
    render(<MobilePrimaryActionBar />);
    fireEvent.click(screen.getByRole("button", { name: "Save plan" }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Clear plan" })).not.toBeInTheDocument();
  });
});
