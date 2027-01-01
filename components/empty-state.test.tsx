import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChefHat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "./empty-state";

const base = {
  icon: ChefHat,
  title: "No recipes yet",
  description: "Recipes you create appear here.",
};

describe("EmptyState", () => {
  it("renders title and description inside a status region", () => {
    render(<EmptyState size="page" {...base} />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("No recipes yet");
    expect(status).toHaveTextContent("Recipes you create appear here.");
  });

  it("hides the icon from assistive technology", () => {
    render(<EmptyState size="section" {...base} />);
    const hidden = screen.getByRole("status").querySelector("[aria-hidden='true']");
    expect(hidden).not.toBeNull();
    expect(hidden?.querySelector("svg")).not.toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("renders exactly the given action", () => {
    render(<EmptyState size="page" {...base} action={<Button>Create recipe</Button>} />);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Create recipe" })).toBeInTheDocument();
  });

  it("renders no buttons without an action", () => {
    render(<EmptyState size="inline" {...base} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each(["page", "section", "inline"] as const)("exposes data-size=%s", (size) => {
    render(<EmptyState size={size} {...base} />);
    expect(screen.getByRole("status")).toHaveAttribute("data-size", size);
  });

  it("marks grid spanning with data-grid", () => {
    render(<EmptyState size="section" grid {...base} />);
    expect(screen.getByRole("status")).toHaveAttribute("data-grid", "true");
  });
});
