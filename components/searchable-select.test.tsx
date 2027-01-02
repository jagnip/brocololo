import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SearchableSelect } from "@/components/ui/searchable-select";

const props = {
  options: [{ value: "a", label: "Apple" }],
  onValueChange: vi.fn(),
  placeholder: "Select fruit…",
  searchPlaceholder: "Search fruit…",
  emptyLabel: "No fruit found",
};

describe("SearchableSelect invalid state", () => {
  it("marks the combobox invalid when aria-invalid is set", () => {
    render(<SearchableSelect {...props} value={null} aria-invalid />);
    expect(screen.getByRole("combobox")).toHaveAttribute("aria-invalid", "true");
  });

  it("is valid by default", () => {
    render(<SearchableSelect {...props} value={null} />);
    expect(screen.getByRole("combobox")).not.toHaveAttribute("aria-invalid");
  });

  it("marks the linked variant invalid too", () => {
    render(<SearchableSelect {...props} value="a" getSelectedOptionHref={() => "/apple"} aria-invalid />);
    expect(screen.getByRole("combobox")).toHaveAttribute("aria-invalid", "true");
  });
});
