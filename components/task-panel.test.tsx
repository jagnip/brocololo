import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TaskPanel, TaskPanelSection } from "./task-panel";

const viewport = vi.hoisted(() => ({ mobile: false }));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => viewport.mobile }));

describe.each([false, true])("TaskPanel mobile=%s", (mobile) => {
  it("provides an accessible title, description, content and close action", () => {
    viewport.mobile = mobile;
    const onOpenChange = vi.fn();
    render(<TaskPanel open onOpenChange={onOpenChange} title="Browse items" description="Choose items" footer={<button>Done</button>}>Results</TaskPanel>);
    expect(screen.getByRole("dialog", { name: "Browse items", description: "Choose items" })).toBeInTheDocument();
    expect(screen.getByText("Results")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("does not render a footer when none is supplied", () => {
    viewport.mobile = mobile;
    render(<TaskPanel open onOpenChange={vi.fn()} title="Edit items" description="Edit your items">Results</TaskPanel>);
    expect(screen.queryByRole("button", { name: "Done" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Edit items" }).querySelector('[data-slot$="-footer"]')).not.toBeInTheDocument();
  });
});

it("applies viewport positioning only to the mobile drawer", () => {
  viewport.mobile = true;
  const props = { open: true, onOpenChange: vi.fn(), title: "Edit items", description: "Edit your items", mobileViewport: { height: 300, bottomInset: 250 }, children: "Results" };
  const { rerender } = render(<TaskPanel {...props} />);
  expect(screen.getByRole("dialog", { name: "Edit items" })).toHaveStyle({ bottom: "250px", height: "300px" });
  rerender(<TaskPanel {...props} mobileViewport={{ height: 2000, bottomInset: 0 }} />);
  expect(screen.getByRole("dialog", { name: "Edit items" })).toHaveStyle({ bottom: "0px", height: `${window.innerHeight * 5 / 6}px` });
  viewport.mobile = false;
  rerender(<TaskPanel {...props} />);
  expect(screen.getByRole("dialog", { name: "Edit items" }).style.bottom).toBe("");
  expect(screen.getByRole("dialog", { name: "Edit items" }).style.height).toBe("");
});

describe.each([false, true])("TaskPanelSection mobile=%s", (mobile) => {
  it("renders its content inside the panel body", () => {
    viewport.mobile = mobile;
    render(
      <TaskPanel open onOpenChange={vi.fn()} title="Add to snack" description="Choose a recipe or add ingredients.">
        <TaskPanelSection>Meal field</TaskPanelSection>
        <TaskPanelSection separated>Ingredients</TaskPanelSection>
      </TaskPanel>,
    );
    const dialog = screen.getByRole("dialog", { name: "Add to snack" });
    const sections = dialog.querySelectorAll('[data-slot="task-panel-section"]');
    expect(sections).toHaveLength(2);
    expect(sections[0]).toHaveTextContent("Meal field");
    expect(sections[0]).not.toHaveAttribute("data-separated");
    expect(sections[1]).toHaveAttribute("data-separated", "true");
  });
});
