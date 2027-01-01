import { act, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PlannerLogSharedShell } from "./planner-log-shared-shell";
import { generateGroceryListFromPlan, getGroceryGenerationMealOptions } from "@/actions/shopping-list-actions";
import { toast } from "sonner";

const { setState, resetState, planEditor, logView } = vi.hoisted(() => ({
  setState: vi.fn(),
  resetState: vi.fn(),
  planEditor: vi.fn(),
  logView: vi.fn(),
}));
const searchParams = new URLSearchParams("tab=plan");

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => searchParams,
}));
const setSaving = vi.fn();
vi.mock("@/components/context/topbar-context", () => ({
  useTopbar: () => ({ isLogFilterPending: false, setSaving }),
}));
vi.mock("@/components/planner/plan-topbar-state-context", () => ({
  usePlanTopbarState: () => ({ setState, resetState }),
}));
vi.mock("@/components/planner/plan-editor", () => ({
  PlanEditor: (props: unknown) => {
    planEditor(props);
    return <div>Household meal editor</div>;
  },
}));
vi.mock("@/components/log/log-day-view", () => ({
  LogDayViewController: (props: unknown) => {
    logView(props);
    return <div>Actual intake</div>;
  },
}));
vi.mock("@/components/planner/plan-date-range-dialog", () => ({
  PlanDateRangeDialog: () => null,
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/actions/planner-actions", () => ({ deletePlanAction: vi.fn() }));
vi.mock("@/actions/shopping-list-actions", () => ({
  generateGroceryListFromPlan: vi.fn(),
  getGroceryGenerationMealOptions: vi.fn(),
}));

const props: ComponentProps<typeof PlannerLogSharedShell> = {
  planId: "plan-1",
  initialTab: "plan",
  initialDateRange: { start: "2026-10-09", end: "2026-10-15" },
  initialSelectedDayKey: "2026-10-09",
  initialPlan: [],
  plannerRecipes: [],
  ingredientOptions: [],
  plannedMealsBySlotKey: {},
  familyMembers: [],
  familyMemberId: "member-1",
  logData: {
    logId: "log-1",
    days: [],
    plannerPool: [],
    recipeOptions: [],
    ingredientOptions: [],
    ingredientFormDependencies: { categories: [], units: [], gramsUnitId: "grams", iconOptions: [] },
  },
  hasExistingShoppingList: false,
};

describe("separate planning and logging surfaces", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows only the meal editor on Meal plan, without Manage/Track tabs", () => {
    render(<PlannerLogSharedShell {...props} />);

    expect(screen.queryByRole("heading", { name: "Meal plan", level: 1 })).not.toBeInTheDocument();
    expect(screen.queryByText("Arrange your household's meals and turn your plan into a grocery list.")).not.toBeInTheDocument();
    expect(screen.getByText("Household meal editor")).toBeInTheDocument();
    expect(logView).not.toHaveBeenCalled();
    expect(screen.queryByRole("tab", { name: "Manage" })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Track" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Open log" })).not.toBeInTheDocument();
    expect(setState).toHaveBeenCalledWith(expect.objectContaining({ onDeletePlan: expect.any(Function) }));
  });

  it("shows only actual intake on Log and does not register plan-management actions", () => {
    // A stale tab parameter must not turn the Log route into a plan editor.
    render(<PlannerLogSharedShell {...props} initialTab="log" />);

    expect(screen.queryByRole("heading", { name: "Log", level: 1 })).not.toBeInTheDocument();
    expect(screen.queryByText("Record what each person actually ate, one day at a time.")).not.toBeInTheDocument();
    expect(screen.getByText("Actual intake")).toBeInTheDocument();
    expect(planEditor).not.toHaveBeenCalled();
    expect(setState).toHaveBeenCalledWith({ onEditPresets: undefined });
    expect(screen.queryByRole("link", { name: "View meal plan" })).not.toBeInTheDocument();
    expect(logView).toHaveBeenCalledWith(expect.objectContaining({
      familyMemberId: "member-1",
      initialSelectedDayKey: "2026-10-09",
      allowDayManagement: false,
      ingredientFormDependencies: props.logData?.ingredientFormDependencies,
    }));
  });

  it("explains a missing log", () => {
    render(<PlannerLogSharedShell {...props} initialTab="log" logData={null} />);

    expect(screen.getByRole("status")).toHaveTextContent("No log for this plan");
    expect(screen.getByRole("link", { name: "Open Log" })).toHaveAttribute("href", "/log");
    expect(planEditor).not.toHaveBeenCalled();
  });

  it("explains no ingredients to buy without generating or showing an error", async () => {
    vi.mocked(getGroceryGenerationMealOptions).mockResolvedValue({
      type: "success",
      meals: [],
    });
    render(<PlannerLogSharedShell {...props} hasExistingShoppingList />);

    await act(async () => {
      setState.mock.calls.at(-1)![0].onGenerateGroceryList();
    });

    expect(getGroceryGenerationMealOptions).toHaveBeenCalledWith("plan-1");
    expect(screen.getByRole("status")).toHaveTextContent("No ingredients to buy");
    expect(screen.getByRole("button", { name: "Generate list" })).toBeDisabled();
    expect(screen.queryByText("Replace existing grocery list?")).not.toBeInTheDocument();
    expect(generateGroceryListFromPlan).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("reports plan autosave to the header instead of an in-page status line", () => {
    render(<PlannerLogSharedShell {...props} />);
    const editorProps = planEditor.mock.calls.at(-1)![0];
    act(() => editorProps.onSaveStatusChange(true));
    expect(setSaving).toHaveBeenLastCalledWith("plan", true);
    // No in-flow status line, so saving can't shift the page.
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    act(() => editorProps.onSaveStatusChange(false));
    expect(setSaving).toHaveBeenLastCalledWith("plan", false);
  });

  it("keeps Log filters and view controls without the removed header", () => {
    render(<PlannerLogSharedShell {...props} initialTab="log" />);
    const logProps = logView.mock.calls.at(-1)![0];
    act(() => logProps.onRegisterToolbarControls({
      filters: <div>Person and day controls</div>,
      viewSwitcher: <div>Day and all-days controls</div>,
    }));
    expect(screen.getByText("Person and day controls")).toBeInTheDocument();
    expect(screen.getByText("Day and all-days controls")).toBeInTheDocument();
    expect(
      screen.getByText("Day and all-days controls").compareDocumentPosition(
        screen.getByText("Person and day controls"),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
