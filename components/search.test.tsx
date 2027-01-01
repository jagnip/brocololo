import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SearchInput } from "./search";

const push = vi.fn();
let currentQuery = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => "/recipes",
  useSearchParams: () => new URLSearchParams(currentQuery),
}));

describe("SearchInput", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    push.mockClear();
    currentQuery = "q=tofu";
  });

  it("follows the URL when the search is cleared elsewhere, without pushing it back", () => {
    const { rerender } = render(<SearchInput placeholder="Search" />);
    expect(screen.getByRole("searchbox")).toHaveValue("tofu");

    currentQuery = "";
    rerender(<SearchInput placeholder="Search" />);
    expect(screen.getByRole("searchbox")).toHaveValue("");

    act(() => { vi.advanceTimersByTime(1000); });
    expect(push).not.toHaveBeenCalled();
  });

  it("does not overwrite text typed while the URL catches up", () => {
    currentQuery = "";
    const { rerender } = render(<SearchInput placeholder="Search" />);
    const input = screen.getByRole("searchbox");
    act(() => {
      input.focus();
    });
    // Simulate typing "to", the debounce pushing it, then typing "tof" before the URL updates.
    const setValue = (value: string) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      setter.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };
    act(() => setValue("to"));
    act(() => { vi.advanceTimersByTime(300); });
    expect(push).toHaveBeenLastCalledWith("/recipes?q=to");
    act(() => setValue("tof"));
    currentQuery = "q=to";
    rerender(<SearchInput placeholder="Search" />);
    expect(screen.getByRole("searchbox")).toHaveValue("tof");
  });
});
